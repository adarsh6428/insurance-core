#!/bin/bash
# Deploy Script for Insurance Apps v2.3
# Handles building and uploading InsuranceCoreApp and InsuranceClientApp
# Features: rsync incremental uploads via WSL, fallback to pscp/scp

set -e

# === Colors ===
readonly RED='\033[0;31m'
readonly GREEN='\033[0;32m'
readonly YELLOW='\033[0;33m'
readonly BLUE='\033[0;34m'
readonly CYAN='\033[0;36m'
readonly BOLD='\033[1m'
readonly DIM='\033[2m'
readonly NC='\033[0m'

# === Icons ===
readonly ICON_OK="${GREEN}[OK]${NC}"
readonly ICON_FAIL="${RED}[FAIL]${NC}"
readonly ICON_WARN="${YELLOW}[!]${NC}"
readonly ICON_DONE="${GREEN}[DONE]${NC}"

# === Timing ===
SCRIPT_START_TIME=$(date +%s)
STEP_START_TIME=0

format_duration() {
    local secs=$1
    if [ "$secs" -ge 60 ]; then
        local mins=$((secs / 60))
        local remaining_secs=$((secs % 60))
        echo "${mins}m ${remaining_secs}s"
    else
        echo "${secs}s"
    fi
}

log_step_start() {
    STEP_START_TIME=$(date +%s)
}

log_step_done() {
    local end_time=$(date +%s)
    local duration=$((end_time - STEP_START_TIME))
    local formatted=$(format_duration $duration)
    local timestamp=$(date +%H:%M:%S)
    echo -e "    ${DIM}--- $formatted @ $timestamp ---${NC}"
}

# === Notifications ===
notify() {
    local title="$1"
    local message="$2"
    local type="${3:-info}"  # info, success, error

    # Windows toast notification via PowerShell
    if command -v powershell.exe &>/dev/null; then
        powershell.exe -NoProfile -Command "
            # Play sound
            [System.Media.SystemSounds]::Exclamation.Play()

            # Add emoji based on type
            \$icon = if ('$type' -eq 'success') { [char]::ConvertFromUtf32(0x1F680) } elseif ('$type' -eq 'error') { [char]::ConvertFromUtf32(0x274C) } else { [char]::ConvertFromUtf32(0x2139) }
            \$titleText = \"\$icon $title\"

            # Toast notification
            [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
            [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null

            \$template = @\"
<toast duration=\"short\">
    <visual>
        <binding template=\"ToastGeneric\">
            <text>\$titleText</text>
            <text>$message</text>
        </binding>
    </visual>
    <audio src=\"ms-winsoundevent:Notification.Default\" silent=\"true\"/>
</toast>
\"@

            \$xml = New-Object Windows.Data.Xml.Dom.XmlDocument
            \$xml.LoadXml(\$template)

            \$appId = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
            \$toast = [Windows.UI.Notifications.ToastNotification]::new(\$xml)
            [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier(\$appId).Show(\$toast)
        " 2>/dev/null &
    fi
}

# === Paths ===
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
CORE_DIR="$SCRIPT_DIR"

# Read client path from Deploy Manager config (~/.nvest/deploy-clients.json)
# Falls back to sibling directory if config unavailable
DEPLOY_CONFIG="$HOME/.nvest/deploy-clients.json"
CLIENT_DIR=""
if [[ -f "$DEPLOY_CONFIG" ]]; then
    # Extract defaultClient name, then its frontendPath (no jq dependency)
    local_default=$(grep -o '"defaultClient"[[:space:]]*:[[:space:]]*"[^"]*"' "$DEPLOY_CONFIG" | head -1 | sed 's/.*: *"\([^"]*\)".*/\1/')
    if [[ -n "$local_default" ]]; then
        # Find the client block and extract frontendPath
        CLIENT_DIR=$(grep -A5 "\"$local_default\"" "$DEPLOY_CONFIG" | grep '"frontendPath"' | head -1 | sed 's/.*: *"\([^"]*\)".*/\1/' | sed 's/\\\\/\//g')
    fi
fi
CLIENT_DIR="${CLIENT_DIR:-$ROOT_DIR/InsuranceClientApp}"

# === CLI Options ===
OPT_BUMP="ask"            # ask | yes | no
OPT_CHECK="ask"           # ask | yes | no
OPT_WITH_CLIENT=false

# === Server Config ===
SERVER_USER="ubuntu"
SERVER_IP_PRIMARY="10.0.0.138"
SERVER_IP_FALLBACK="15.207.48.230"
SERVER_IP="$SERVER_IP_PRIMARY"
SFTP_HOST="$SERVER_USER@$SERVER_IP"
SFTP_CORE_PATH="/home/ubuntu/ModuleFormFrontendUI/InsuranceCoreApp"
SFTP_CLIENT_PATH="/home/ubuntu/ModuleFormFrontendUI/InsuranceClientApp"
HOSTKEY="SHA256:fZz9KVeaBIqnSqR6D9umaPjZP4GdpXxs36MWQ8hj6SQ"

# === SSH Keys ===
PPK_KEY="$CORE_DIR/BITool_Exide_1_2.ppk"
OPENSSH_KEY="$CORE_DIR/server_key.pem"

# === Server Connectivity (fallback to public IP) ===
check_server_connectivity() {
    local ssh_test_cmd

    # Build a quick SSH test command based on available keys
    if [[ -f "$OPENSSH_KEY" ]]; then
        ssh_test_cmd="ssh -o StrictHostKeyChecking=no -o BatchMode=yes -o ConnectTimeout=5 -i $OPENSSH_KEY"
    elif [[ -f "$PPK_KEY" ]] && command -v plink &>/dev/null; then
        ssh_test_cmd="plink -batch -ssh -hostkey $HOSTKEY -i $PPK_KEY"
    else
        return 0  # No key yet, skip check — detect_ssh will handle it
    fi

    # Try primary IP
    if $ssh_test_cmd "$SERVER_USER@$SERVER_IP_PRIMARY" "echo ok" &>/dev/null; then
        SERVER_IP="$SERVER_IP_PRIMARY"
    else
        echo -e "    ${YELLOW}[!]${NC} Private IP unreachable, trying public IP..."
        if $ssh_test_cmd "$SERVER_USER@$SERVER_IP_FALLBACK" "echo ok" &>/dev/null; then
            SERVER_IP="$SERVER_IP_FALLBACK"
            echo -e "    ${GREEN}[OK]${NC} Using public IP: $SERVER_IP_FALLBACK"
        else
            echo -e "    ${RED}[FAIL]${NC} Cannot reach server on either IP"
            notify "Deploy Failed" "Cannot connect to server" "error"
            exit 1
        fi
    fi
    SFTP_HOST="$SERVER_USER@$SERVER_IP"
}

# === rsync/WSL Support ===
WSL_DISTRO=""
USE_RSYNC=false
RSYNC_STATS=""

# Get WSL Ubuntu distro name
get_wsl_ubuntu_distro() {
    if ! command -v wsl.exe &>/dev/null; then
        return 1
    fi

    # List WSL distros and find Ubuntu
    local distros
    distros=$(wsl.exe -l -q 2>/dev/null | tr -d '\r' | tr -d '\0' | grep -i ubuntu | head -1)

    if [[ -n "$distros" ]]; then
        WSL_DISTRO="$distros"
        return 0
    fi
    return 1
}

# Install rsync in WSL if not present
install_rsync_wsl() {
    if [[ -z "$WSL_DISTRO" ]]; then
        return 1
    fi

    echo -e "    ${YELLOW}Installing rsync in WSL...${NC}"
    if wsl.exe -d "$WSL_DISTRO" -- bash -c "which rsync >/dev/null 2>&1 || (sudo apt-get update -qq && sudo apt-get install -y rsync)" 2>/dev/null; then
        echo -e "    ${ICON_OK} rsync installed successfully"
        return 0
    else
        echo -e "    ${ICON_WARN} rsync install failed - try manually: wsl -d $WSL_DISTRO -- sudo apt-get install rsync"
        return 1
    fi
}

# Check if rsync is available in WSL (auto-install if missing)
check_rsync_available() {
    if ! get_wsl_ubuntu_distro; then
        return 1
    fi

    # Check if rsync is installed in WSL
    if wsl.exe -d "$WSL_DISTRO" -- which rsync &>/dev/null; then
        USE_RSYNC=true
        return 0
    fi

    # Try to install rsync automatically
    if install_rsync_wsl; then
        USE_RSYNC=true
        return 0
    fi

    return 1
}

# Convert path to WSL /mnt/ format
# /d/Nvest/foo → /mnt/d/Nvest/foo (Git Bash POSIX)
# D:/Nvest/foo → /mnt/d/Nvest/foo (Windows)
to_wsl_path() {
    local path="$1"
    # Windows-style: D:/foo or D:\foo → /mnt/d/foo
    if [[ "$path" =~ ^([A-Za-z]):[\\/](.*)$ ]]; then
        local drive="${BASH_REMATCH[1],,}"
        echo "/mnt/$drive/${BASH_REMATCH[2]}"
    # Git Bash POSIX: /d/foo → /mnt/d/foo
    elif [[ "$path" =~ ^/([a-zA-Z])/ ]]; then
        echo "/mnt${path}"
    else
        echo "$path"
    fi
}

# Write rsync helper script to WSL (avoids quoting issues across shells)
install_rsync_script() {
    MSYS_NO_PATHCONV=1 wsl.exe -d "$WSL_DISTRO" -- tee /tmp/frontend_rsync.sh > /dev/null << 'RSYNCEOF'
#!/bin/bash
KEY_SRC="$1"
SOURCE="$2"
DEST_HOST="$3"
DEST_PATH="$4"

KEY_TMP="/tmp/deploy_frontend_key_$$"
cp "$KEY_SRC" "$KEY_TMP" && chmod 600 "$KEY_TMP"

rsync -az --checksum --delete --stats \
    -e "ssh -i $KEY_TMP -o StrictHostKeyChecking=no -o BatchMode=yes" \
    "$SOURCE/" "$DEST_HOST:$DEST_PATH/"
EXIT=$?

rm -f "$KEY_TMP"
exit $EXIT
RSYNCEOF
    MSYS_NO_PATHCONV=1 wsl.exe -d "$WSL_DISTRO" -- chmod +x /tmp/frontend_rsync.sh
}

RSYNC_SCRIPT_INSTALLED=false

# rsync upload with incremental transfer (checksum-based)
# Converts paths directly to /mnt/ format (no wslpath dependency)
rsync_upload() {
    local source_dir="$1"
    local dest_path="$2"
    local key_path="$3"

    # Install rsync script in WSL on first use
    if ! $RSYNC_SCRIPT_INSTALLED; then
        install_rsync_script
        RSYNC_SCRIPT_INSTALLED=true
    fi

    # Convert to WSL /mnt/ paths directly
    local wsl_source
    wsl_source=$(to_wsl_path "$source_dir")
    local wsl_key
    wsl_key=$(to_wsl_path "$key_path")

    local rsync_output
    rsync_output=$(MSYS_NO_PATHCONV=1 wsl.exe -d "$WSL_DISTRO" -- /tmp/frontend_rsync.sh "$wsl_key" "$wsl_source" "$SFTP_HOST" "$dest_path" 2>&1)

    local exit_code=$?

    if [[ $exit_code -eq 0 ]]; then
        local transferred=$(echo "$rsync_output" | grep "Number of regular files transferred" | awk '{print $NF}')
        local total_size=$(echo "$rsync_output" | grep "Total transferred file size" | awk '{print $NF}')
        if [[ -n "$transferred" ]] && [[ "$transferred" != "0" ]]; then
            RSYNC_STATS="$transferred files, $total_size"
        else
            RSYNC_STATS="no changes"
        fi
    else
        echo "$rsync_output"
    fi

    return $exit_code
}

# === Git Push (with deploy token for branch protection bypass) ===
# Reads a GitHub PAT from ~/.nvest/deploy-token to push version bump
# commits without triggering branch protection rules.
# Setup: run `deploy setup-token` once to configure.
DEPLOY_TOKEN_FILE="$HOME/.nvest/deploy-token"

git_push_with_token() {
    local branch
    branch=$(git rev-parse --abbrev-ref HEAD)

    # If deploy token exists, use it to bypass branch protection
    if [[ -f "$DEPLOY_TOKEN_FILE" ]]; then
        local token
        token=$(tr -d '[:space:]' < "$DEPLOY_TOKEN_FILE")
        if [[ -n "$token" ]]; then
            local remote_url
            remote_url=$(git remote get-url origin)
            # Inject token into HTTPS URL: https://github.com/... → https://TOKEN@github.com/...
            local auth_url
            auth_url=$(echo "$remote_url" | sed "s|https://\([^@]*@\)\?|https://${token}@|")
            if git push "$auth_url" "HEAD:$branch" 2>/dev/null; then
                return 0
            fi
            echo -e "    ${YELLOW}[!]${NC} Token push failed, trying normal push..."
        fi
    fi

    # Fallback: normal push (works for admins)
    git push 2>/dev/null
}

setup_token() {
    echo ""
    echo -e "  ${BOLD}Deploy Token Setup${NC}"
    echo ""
    echo "  This stores a GitHub PAT for automated version bump pushes."
    echo "  The token bypasses branch protection for deploy commits."
    echo ""
    echo -e "  ${CYAN}Create a token at:${NC}"
    echo "    GitHub → Settings → Developer settings → Fine-grained tokens"
    echo ""
    echo "  Required settings:"
    echo "    • Repository access: Only select InsuranceCoreApp + InsuranceClientApp"
    echo "    • Permissions → Contents: Read and write"
    echo ""
    echo "  Then in each repo → Settings → Branches → Protection rule:"
    echo "    • Allow specified actors to bypass → add the token user"
    echo ""
    echo -n "  Paste token (hidden): "
    read -rs token
    echo ""

    if [[ -z "$token" ]]; then
        echo -e "  ${ICON_FAIL} No token provided"
        return 1
    fi

    mkdir -p "$(dirname "$DEPLOY_TOKEN_FILE")"
    echo "$token" > "$DEPLOY_TOKEN_FILE"
    chmod 600 "$DEPLOY_TOKEN_FILE"
    echo -e "  ${ICON_OK} Token saved to $DEPLOY_TOKEN_FILE"
    echo ""
}

# === Dist Cleanup ===
# Windows file locking (indexer, antivirus, WSL mounts) can prevent Vite's
# emptyOutDir from deleting dist/. This helper retries with backoff.
clean_dist() {
    local dir="$1/dist"
    [[ -d "$dir" ]] || return 0
    for attempt in 1 2 3; do
        rm -rf "$dir" 2>/dev/null && return 0
        sleep "$attempt"
    done
    # Last resort: rename and delete in background
    local tmp="${dir}_old_$$"
    mv "$dir" "$tmp" 2>/dev/null && rm -rf "$tmp" &
}

# === Spinner ===
SPINNER_PID=""

start_spinner() {
    local msg="$1"
    local spin_chars='|/-\'
    local i=0

    # Hide cursor
    tput civis 2>/dev/null || true

    while true; do
        local char="${spin_chars:$i:1}"
        printf "\r    ${CYAN}[%s]${NC} %s " "$char" "$msg"
        i=$(( (i + 1) % 4 ))
        sleep 0.1
    done &
    SPINNER_PID=$!
}

stop_spinner() {
    local exit_code=${1:-0}
    local msg="$2"
    local extra_info="${3:-}"

    # Kill spinner process
    if [[ -n "$SPINNER_PID" ]] && kill -0 "$SPINNER_PID" 2>/dev/null; then
        kill "$SPINNER_PID" 2>/dev/null
        wait "$SPINNER_PID" 2>/dev/null || true
    fi
    SPINNER_PID=""

    # Show cursor
    tput cnorm 2>/dev/null || true

    # Clear line and show result
    printf "\r%-80s\r" " "
    if [[ $exit_code -eq 0 ]]; then
        if [[ -n "$extra_info" ]]; then
            echo -e "    ${ICON_OK} $msg ${DIM}($extra_info)${NC}"
        else
            echo -e "    ${ICON_OK} $msg"
        fi
    else
        echo -e "    ${ICON_FAIL} $msg"
    fi
}

# Run command with spinner
run_with_spinner() {
    local msg="$1"
    shift
    local cmd_output=$(mktemp)

    start_spinner "$msg"

    if "$@" > "$cmd_output" 2>&1; then
        stop_spinner 0 "$msg"
        rm -f "$cmd_output"
        return 0
    else
        local exit_code=$?
        stop_spinner 1 "$msg"
        echo -e "    ${DIM}$(tail -20 "$cmd_output")${NC}"
        rm -f "$cmd_output"
        notify "Deploy Failed" "$msg failed" "error"
        return $exit_code
    fi
}

# Run upload with spinner and show rsync stats
run_upload_with_spinner() {
    local msg="$1"
    local upload_func="$2"
    local cmd_output=$(mktemp)

    start_spinner "$msg"

    if "$upload_func" > "$cmd_output" 2>&1; then
        local stats_info=""
        if $USE_RSYNC && [[ -n "$RSYNC_STATS" ]]; then
            stats_info="$RSYNC_STATS"
        fi
        stop_spinner 0 "$msg" "$stats_info"
        rm -f "$cmd_output"
        return 0
    else
        local exit_code=$?
        stop_spinner 1 "$msg"
        echo -e "    ${DIM}$(tail -20 "$cmd_output")${NC}"
        rm -f "$cmd_output"
        notify "Deploy Failed" "$msg failed" "error"
        return $exit_code
    fi
}

# === SSH Detection ===
USE_PLINK=false
USE_OPENSSH=false

detect_ssh() {
    # Check for rsync via WSL first (fastest incremental transfers)
    if [[ -f "$OPENSSH_KEY" ]] && check_rsync_available; then
        USE_OPENSSH=true
        chmod 600 "$OPENSSH_KEY" 2>/dev/null || true
        echo -e "${DIM}  Mode:    rsync via WSL ($WSL_DISTRO) ${GREEN}[incremental]${NC}"
        return
    fi

    # Try PPK + plink
    if [[ -f "$PPK_KEY" ]] && command -v plink &>/dev/null && command -v pscp &>/dev/null; then
        USE_PLINK=true
        echo -e "${DIM}  Mode:    PuTTY (pscp)${NC}"
    elif [[ -f "$OPENSSH_KEY" ]] && command -v scp &>/dev/null; then
        USE_OPENSSH=true
        chmod 600 "$OPENSSH_KEY" 2>/dev/null || true
        echo -e "${DIM}  Mode:    OpenSSH (scp)${NC}"
    else
        echo -e "${ICON_FAIL} No SSH method available!"
        echo "    Expected: $PPK_KEY (with plink/pscp)"
        echo "         Or: $OPENSSH_KEY (with scp)"
        exit 1
    fi
}

# === Upload Functions ===
upload_core() {
    RSYNC_STATS=""
    if $USE_RSYNC; then
        # Use rsync for incremental transfer (only changed files)
        rsync_upload "$(pwd)/dist" "$SFTP_CORE_PATH" "$OPENSSH_KEY"
    elif $USE_PLINK; then
        pscp -scp -hostkey "$HOSTKEY" -i "$PPK_KEY" -r dist/* "$SFTP_HOST:$SFTP_CORE_PATH/" >/dev/null 2>&1
    else
        scp -o StrictHostKeyChecking=no -o BatchMode=yes -i "$OPENSSH_KEY" -r dist/* "$SFTP_HOST:$SFTP_CORE_PATH/" >/dev/null 2>&1
    fi
}

upload_client() {
    RSYNC_STATS=""
    if $USE_RSYNC; then
        # Use rsync for incremental transfer (only changed files)
        rsync_upload "$(pwd)/dist" "$SFTP_CLIENT_PATH" "$OPENSSH_KEY"
    elif $USE_PLINK; then
        pscp -scp -hostkey "$HOSTKEY" -i "$PPK_KEY" -r dist/* "$SFTP_HOST:$SFTP_CLIENT_PATH/" >/dev/null 2>&1
    else
        scp -o StrictHostKeyChecking=no -o BatchMode=yes -i "$OPENSSH_KEY" -r dist/* "$SFTP_HOST:$SFTP_CLIENT_PATH/" >/dev/null 2>&1
    fi
}

# === Version Check ===
SELECTED_VERSION=""

check_core_upgrade() {
    cd "$CORE_DIR"

    # Get current version from package.json
    local current_version=$(grep '"version"' package.json | sed 's/.*: "\(.*\)".*/\1/')

    # Get all versions from npm registry
    local all_versions=$(npm view @nvest-solutions/insurance-core versions --json 2>/dev/null | tr -d '[]"\n ' | tr ',' '\n')

    if [[ -z "$all_versions" ]]; then
        echo -e "    ${YELLOW}[!]${NC} Could not fetch versions from npm"
        return 0
    fi

    # Find versions newer than current
    local newer_versions=()
    local found_current=false

    while IFS= read -r ver; do
        if [[ "$ver" == "$current_version" ]]; then
            found_current=true
            continue
        fi
        if $found_current && [[ -n "$ver" ]]; then
            newer_versions+=("$ver")
        fi
    done <<< "$all_versions"

    echo -e "${DIM}  Current: v$current_version${NC}"

    if [[ ${#newer_versions[@]} -eq 0 ]]; then
        echo -e "${DIM}  Status:  Up to date${NC}"
        return 0
    fi

    # Show available newer versions
    echo -e "  ${YELLOW}Newer versions available:${NC}"
    local i=1
    for ver in "${newer_versions[@]}"; do
        echo -e "    ${CYAN}[$i]${NC} v$ver"
        ((i++))
    done
    echo -e "    ${DIM}[0] Skip - continue with current${NC}"
    echo ""
    echo -n -e "  Select version to upgrade to [0-$((i-1))]: "
    read -r choice

    if [[ "$choice" =~ ^[0-9]+$ ]] && [[ "$choice" -gt 0 ]] && [[ "$choice" -le ${#newer_versions[@]} ]]; then
        SELECTED_VERSION="${newer_versions[$((choice-1))]}"
        echo -e "    ${ICON_OK} Will upgrade to v$SELECTED_VERSION"
    else
        echo -e "    ${DIM}Continuing with v$current_version${NC}"
    fi
}

# === Deploy Functions ===

deploy_core() {
    clean_dist "$CORE_DIR"
    local do_publish=false
    local deploy_start=$(date +%s)
    local start_timestamp=$(date '+%Y-%m-%d %H:%M:%S')

    # Determine if we should publish based on OPT_BUMP flag
    case "$OPT_BUMP" in
        yes) do_publish=true ;;
        no)  do_publish=false ;;
        *)   # Interactive prompt
            echo ""
            echo -n -e "    Bump version & publish to npm? [y/N]: "
            read -r response
            [[ "$response" =~ ^[Yy]$ ]] && do_publish=true
            ;;
    esac

    if $do_publish; then
        local TOTAL_STEPS=6
        echo ""
        echo -e "${CYAN}+----------------------------------------------------------+${NC}"
        echo -e "${CYAN}|${NC}  ${BOLD}DEPLOY${NC}: Core (with version bump + npm publish)"
        echo -e "${CYAN}+----------------------------------------------------------+${NC}"
        echo -e "${DIM}  Started: $start_timestamp${NC}"
        echo -e "${DIM}  Server:  $SFTP_HOST${NC}"
        detect_ssh
        check_core_upgrade
        echo ""

        cd "$CORE_DIR"

        # Step 1: Pull latest
        echo -e "${BOLD}${BLUE}[1/$TOTAL_STEPS]${NC} ${BOLD}SYNC${NC}"
        log_step_start
        git remote prune origin >/dev/null 2>&1
        run_with_spinner "Pulling latest..." git pull --rebase --autostash
        log_step_done

        # Step 2: Version bump
        echo ""
        echo -e "${BOLD}${BLUE}[2/$TOTAL_STEPS]${NC} ${BOLD}VERSION${NC}"
        log_step_start
        if [[ -n "$SELECTED_VERSION" ]]; then
            npm version "$SELECTED_VERSION" --no-git-tag-version --allow-same-version >/dev/null 2>&1
            echo -e "    ${ICON_OK} Set version to $SELECTED_VERSION"
            VERSION="$SELECTED_VERSION"
        else
            run_with_spinner "Bumping version..." npm version patch --no-git-tag-version
            VERSION=$(grep '"version"' package.json | sed 's/.*: "\(.*\)".*/\1/')
            echo -e "    ${GREEN}New version: $VERSION${NC}"
        fi
        log_step_done

        # Step 3: Git commit
        echo ""
        echo -e "${BOLD}${BLUE}[3/$TOTAL_STEPS]${NC} ${BOLD}GIT COMMIT${NC}"
        log_step_start
        git add package.json package-lock.json >/dev/null 2>&1
        run_with_spinner "Committing..." git commit -m "chore: Bump version to $VERSION"
        git_push_with_token
        log_step_done

        # Step 4: Build library
        echo ""
        echo -e "${BOLD}${BLUE}[4/$TOTAL_STEPS]${NC} ${BOLD}BUILD LIBRARY${NC}"
        log_step_start
        run_with_spinner "Building library for npm..." npm run build:lib
        log_step_done

        # Step 5: Publish npm
        echo ""
        echo -e "${BOLD}${BLUE}[5/$TOTAL_STEPS]${NC} ${BOLD}PUBLISH NPM${NC}"
        log_step_start
        run_with_spinner "Publishing to npm registry..." npm publish --access public
        log_step_done

        # Step 6: Deploy core
        echo ""
        echo -e "${BOLD}${BLUE}[6/$TOTAL_STEPS]${NC} ${BOLD}DEPLOY CORE${NC}"
        log_step_start
        run_with_spinner "Building app..." npm run build
        run_upload_with_spinner "Uploading to server..." upload_core
        log_step_done

        local deploy_end=$(date +%s)
        local total_duration=$((deploy_end - deploy_start))
        local total_fmt=$(format_duration $total_duration)

        echo ""
        echo -e "${GREEN}+----------------------------------------------------------+${NC}"
        echo -e "${GREEN}|${NC}  ${ICON_DONE} ${BOLD}Core v$VERSION deployed${NC} in ${BOLD}$total_fmt${NC}"
        echo -e "${GREEN}+----------------------------------------------------------+${NC}"
        echo ""
        notify "Deploy Complete" "Core v$VERSION deployed in $total_fmt" "success"
    else
        local TOTAL_STEPS=2
        echo ""
        echo -e "${CYAN}+----------------------------------------------------------+${NC}"
        echo -e "${CYAN}|${NC}  ${BOLD}DEPLOY${NC}: Core"
        echo -e "${CYAN}+----------------------------------------------------------+${NC}"
        echo -e "${DIM}  Started: $start_timestamp${NC}"
        detect_ssh
        echo ""

        cd "$CORE_DIR"

        # Step 1: Build
        echo -e "${BOLD}${BLUE}[1/$TOTAL_STEPS]${NC} ${BOLD}BUILD${NC}"
        log_step_start
        run_with_spinner "Building app..." npm run build
        log_step_done

        # Step 2: Upload
        echo ""
        echo -e "${BOLD}${BLUE}[2/$TOTAL_STEPS]${NC} ${BOLD}UPLOAD${NC}"
        log_step_start
        run_upload_with_spinner "Uploading to server..." upload_core
        log_step_done

        local deploy_end=$(date +%s)
        local total_duration=$((deploy_end - deploy_start))
        local total_fmt=$(format_duration $total_duration)

        echo ""
        echo -e "${GREEN}+----------------------------------------------------------+${NC}"
        echo -e "${GREEN}|${NC}  ${ICON_DONE} ${BOLD}Core deployed${NC} in ${BOLD}$total_fmt${NC}"
        echo -e "${GREEN}+----------------------------------------------------------+${NC}"
        echo ""
        notify "Deploy Complete" "Core deployed in $total_fmt" "success"
    fi
}

deploy_publish() {
    clean_dist "$CORE_DIR"
    local deploy_start=$(date +%s)
    local start_timestamp=$(date '+%Y-%m-%d %H:%M:%S')

    echo ""
    echo -e "${CYAN}+----------------------------------------------------------+${NC}"
    echo -e "${CYAN}|${NC}  ${BOLD}PUBLISH${NC}: Version bump + npm publish"
    echo -e "${CYAN}+----------------------------------------------------------+${NC}"
    echo -e "${DIM}  Started: $start_timestamp${NC}"
    echo ""

    cd "$CORE_DIR"

    # Step 1: Sync
    echo -e "${BOLD}${BLUE}[1/4]${NC} ${BOLD}SYNC${NC}"
    log_step_start
    git remote prune origin >/dev/null 2>&1
    run_with_spinner "Pulling latest..." git pull --rebase --autostash
    log_step_done

    # Step 2: Version bump
    echo ""
    echo -e "${BOLD}${BLUE}[2/4]${NC} ${BOLD}VERSION BUMP${NC}"
    log_step_start
    run_with_spinner "Bumping version..." npm version patch --no-git-tag-version
    VERSION=$(grep '"version"' package.json | sed 's/.*: "\(.*\)".*/\1/')
    echo -e "    ${GREEN}New version: $VERSION${NC}"
    log_step_done

    # Step 3: Build library + Publish npm
    echo ""
    echo -e "${BOLD}${BLUE}[3/4]${NC} ${BOLD}BUILD LIB + PUBLISH${NC}"
    log_step_start
    run_with_spinner "Building library for npm..." npm run build:lib
    run_with_spinner "Publishing to npm registry..." npm publish --access public
    log_step_done

    # Step 4: Git commit
    echo ""
    echo -e "${BOLD}${BLUE}[4/4]${NC} ${BOLD}GIT COMMIT${NC}"
    log_step_start
    git add package.json package-lock.json >/dev/null 2>&1
    run_with_spinner "Committing..." git commit -m "chore: Bump version to $VERSION"
    git_push_with_token
    log_step_done

    # Optionally update client version
    local do_client=false
    if $OPT_WITH_CLIENT; then
        do_client=true
    else
        echo ""
        echo -n -e "    Also update client to v$VERSION? [y/N]: "
        read -r response
        [[ "$response" =~ ^[Yy]$ ]] && do_client=true
    fi

    if $do_client; then
        echo ""
        echo -e "${BOLD}${BLUE}[+]${NC} ${BOLD}UPDATE CLIENT${NC}"
        log_step_start
        cd "$CLIENT_DIR"
        git checkout KIWI/develop >/dev/null 2>&1
        git remote prune origin >/dev/null 2>&1
        run_with_spinner "Pulling latest..." git pull
        local client_current=$(grep '"@nvest-solutions/insurance-core"' package.json | sed 's/.*"\^*\([0-9]*\.[0-9]*\.[0-9]*\)".*/\1/')
        echo -e "    ${CYAN}Updating core: v$client_current → v$VERSION${NC}"
        sed -i "s/\"@nvest-solutions\/insurance-core\": \"^[0-9]*\.[0-9]*\.[0-9]*\"/\"@nvest-solutions\/insurance-core\": \"^$VERSION\"/" package.json
        run_with_spinner "Installing dependencies..." npm install
        git add package.json package-lock.json >/dev/null 2>&1
        run_with_spinner "Committing..." git commit -m "chore: Update insurance-core to $VERSION"
        git_push_with_token
        log_step_done
        cd "$CORE_DIR"
    fi

    local deploy_end=$(date +%s)
    local total_duration=$((deploy_end - deploy_start))
    local total_fmt=$(format_duration $total_duration)

    echo ""
    echo -e "${GREEN}+----------------------------------------------------------+${NC}"
    echo -e "${GREEN}|${NC}  ${ICON_DONE} ${BOLD}Published v$VERSION${NC} in ${BOLD}$total_fmt${NC}"
    echo -e "${GREEN}+----------------------------------------------------------+${NC}"
    echo ""
    notify "Publish Complete" "Core v$VERSION published in $total_fmt" "success"
}

CLIENT_CORE_UPGRADED=false

check_client_core_version() {
    cd "$CLIENT_DIR"

    # Get current version from package.json
    local current_version=$(grep '"@nvest-solutions/insurance-core"' package.json | sed 's/.*"\^*\([0-9]*\.[0-9]*\.[0-9]*\)".*/\1/')

    # Get latest version from npm registry
    local latest_version=$(npm view @nvest-solutions/insurance-core version 2>/dev/null || echo "")

    if [[ -z "$latest_version" ]]; then
        echo -e "    ${YELLOW}[!]${NC} Could not fetch latest core version from npm"
        return 0
    fi

    echo -e "    Core:    v$current_version (installed)"

    if [[ "$current_version" != "$latest_version" ]]; then
        echo -e "    ${YELLOW}Latest:  v$latest_version available${NC}"
        echo ""
        echo -n -e "    Upgrade to v$latest_version? [y/N]: "
        read -r response
        if [[ "$response" =~ ^[Yy]$ ]]; then
            # Update package.json with new version
            sed -i "s/\"@nvest-solutions\\/insurance-core\": \"\\^[0-9]*\\.[0-9]*\\.[0-9]*\"/\"@nvest-solutions\\/insurance-core\": \"^$latest_version\"/" package.json
            echo -e "    ${ICON_OK} Updated to v$latest_version"
            CLIENT_CORE_UPGRADED=true
            CLIENT_NEW_VERSION="$latest_version"
        else
            echo -e "    ${DIM}Continuing with v$current_version${NC}"
        fi
    else
        echo -e "    ${DIM}Latest:  v$latest_version (up to date)${NC}"
    fi
}

deploy_client() {
    clean_dist "$CLIENT_DIR"
    local TOTAL_STEPS=4
    local deploy_start=$(date +%s)
    local start_timestamp=$(date '+%Y-%m-%d %H:%M:%S')

    echo ""
    echo -e "${CYAN}+----------------------------------------------------------+${NC}"
    echo -e "${CYAN}|${NC}  ${BOLD}DEPLOY${NC}: Client"
    echo -e "${CYAN}+----------------------------------------------------------+${NC}"
    echo -e "${DIM}  Started: $start_timestamp${NC}"
    detect_ssh
    echo ""

    cd "$CLIENT_DIR"
    git checkout KIWI/develop >/dev/null 2>&1

    # Step 1: Check version
    echo -e "${BOLD}${BLUE}[1/$TOTAL_STEPS]${NC} ${BOLD}CHECK VERSION${NC}"
    log_step_start
    git remote prune origin >/dev/null 2>&1
    run_with_spinner "Pulling latest..." git pull
    case "$OPT_CHECK" in
        yes) check_client_core_version ;;
        no)  echo -e "    ${DIM}Skipping version check${NC}" ;;
        *)   # Interactive prompt
            echo -n -e "    Check & update core version? [Y/n]: "
            read -r response
            if [[ ! "$response" =~ ^[Nn]$ ]]; then
                check_client_core_version
            else
                echo -e "    ${DIM}Skipping version check${NC}"
            fi
            ;;
    esac
    log_step_done

    # Step 2: Install
    echo ""
    echo -e "${BOLD}${BLUE}[2/$TOTAL_STEPS]${NC} ${BOLD}INSTALL${NC}"
    log_step_start
    run_with_spinner "Installing dependencies..." npm install

    # Commit upgraded core version if changed
    if $CLIENT_CORE_UPGRADED; then
        git add package.json package-lock.json >/dev/null 2>&1
        run_with_spinner "Committing..." git commit -m "chore: Update insurance-core to $CLIENT_NEW_VERSION"
        git_push_with_token
    fi
    log_step_done

    # Step 3: Build
    echo ""
    echo -e "${BOLD}${BLUE}[3/$TOTAL_STEPS]${NC} ${BOLD}BUILD${NC}"
    log_step_start
    run_with_spinner "Building app..." npm run build
    log_step_done

    # Step 4: Upload
    echo ""
    echo -e "${BOLD}${BLUE}[4/$TOTAL_STEPS]${NC} ${BOLD}UPLOAD${NC}"
    log_step_start
    run_upload_with_spinner "Uploading to server..." upload_client
    log_step_done

    local deploy_end=$(date +%s)
    local total_duration=$((deploy_end - deploy_start))
    local total_fmt=$(format_duration $total_duration)

    echo ""
    echo -e "${GREEN}+----------------------------------------------------------+${NC}"
    echo -e "${GREEN}|${NC}  ${ICON_DONE} ${BOLD}Client deployed${NC} in ${BOLD}$total_fmt${NC}"
    echo -e "${GREEN}+----------------------------------------------------------+${NC}"
    echo ""

    notify "Deploy Complete" "Client deployed in $total_fmt" "success"

    cd "$CORE_DIR"
}

# === Background job helpers ===
BG_PIDS=()
BG_LOGS=()

# Run command in background, track PID and log file
run_background() {
    local name="$1"
    shift
    local log_file=$(mktemp)
    "$@" > "$log_file" 2>&1 &
    local pid=$!
    BG_PIDS+=("$pid:$name")
    BG_LOGS+=("$log_file")
    echo "$pid"
}

# Wait for background job by PID, show spinner
wait_background() {
    local pid="$1"
    local msg="$2"
    local log_file="$3"

    start_spinner "$msg"
    if wait "$pid" 2>/dev/null; then
        stop_spinner 0 "$msg"
        rm -f "$log_file"
        return 0
    else
        stop_spinner 1 "$msg"
        echo -e "    ${DIM}$(tail -20 "$log_file")${NC}"
        rm -f "$log_file"
        return 1
    fi
}

# Run two tasks in parallel with a single spinner (CMD-safe, no cursor movement)
# Usage: run_parallel "label1" pid1 log1 "label2" pid2 log2
# PIDs must already be running background processes
run_parallel() {
    local label1="$1" pid1="$2" log1="$3"
    local label2="$4" pid2="$5" log2="$6"

    local spin_chars='|/-\'
    local i=0
    local done1=false done2=false
    local ok1=true ok2=true

    start_spinner "$label1 + $label2..."

    while ! $done1 || ! $done2; do
        # Check completions
        if ! $done1 && ! kill -0 "$pid1" 2>/dev/null; then
            wait "$pid1" 2>/dev/null || ok1=false
            done1=true
        fi
        if ! $done2 && ! kill -0 "$pid2" 2>/dev/null; then
            wait "$pid2" 2>/dev/null || ok2=false
            done2=true
        fi

        # Fail fast
        if ! $ok1 || ! $ok2; then
            kill "$pid1" "$pid2" 2>/dev/null || true
            break
        fi
        sleep 0.1
    done

    stop_spinner 0 ""

    # Print results
    if $ok1; then
        echo -e "    ${ICON_OK} ${label1}...done"
    else
        echo -e "    ${ICON_FAIL} ${label1}...failed"
        echo -e "    ${DIM}$(tail -20 "$log1")${NC}"
    fi
    if $ok2; then
        echo -e "    ${ICON_OK} ${label2}...done"
    else
        echo -e "    ${ICON_FAIL} ${label2}...failed"
        echo -e "    ${DIM}$(tail -20 "$log2")${NC}"
    fi

    rm -f "$log1" "$log2"

    if ! $ok1 || ! $ok2; then
        notify "Deploy Failed" "Parallel step failed" "error"
        exit 1
    fi
}

deploy_all() {
    clean_dist "$CORE_DIR"
    clean_dist "$CLIENT_DIR"
    local do_bump=true
    local deploy_start=$(date +%s)
    local start_timestamp=$(date '+%Y-%m-%d %H:%M:%S')

    # Determine bump behavior
    case "$OPT_BUMP" in
        no) do_bump=false ;;
        ask)
            echo ""
            echo -n -e "    Bump version & publish to npm? [Y/n]: "
            read -r response
            [[ "$response" =~ ^[Nn]$ ]] && do_bump=false
            ;;
    esac

    local TOTAL_STEPS=6
    $do_bump || TOTAL_STEPS=4  # Skip bump/lib/publish steps

    echo ""
    echo -e "${CYAN}+----------------------------------------------------------+${NC}"
    if $do_bump; then
        echo -e "${CYAN}|${NC}  ${BOLD}DEPLOY${NC}: Core + Client (Full) ${DIM}[Optimized]${NC}"
    else
        echo -e "${CYAN}|${NC}  ${BOLD}DEPLOY${NC}: Core + Client (Build Only)"
    fi
    echo -e "${CYAN}+----------------------------------------------------------+${NC}"
    echo -e "${DIM}  Started: $start_timestamp${NC}"
    echo -e "${DIM}  Server:  $SFTP_HOST${NC}"
    detect_ssh
    if $do_bump; then
        check_core_upgrade
    fi
    echo ""

    cd "$CORE_DIR"
    local step=0

    if $do_bump; then
        # Step: Sync & Version
        ((step++))
        echo -e "${BOLD}${BLUE}[$step/$TOTAL_STEPS]${NC} ${BOLD}SYNC & VERSION${NC}"
        log_step_start
        git remote prune origin >/dev/null 2>&1
        run_with_spinner "Pulling latest..." git pull --rebase --autostash
        if [[ -n "$SELECTED_VERSION" ]]; then
            npm version "$SELECTED_VERSION" --no-git-tag-version --allow-same-version >/dev/null 2>&1
            echo -e "    ${ICON_OK} Set version to $SELECTED_VERSION"
            VERSION="$SELECTED_VERSION"
        else
            run_with_spinner "Bumping version..." npm version patch --no-git-tag-version
            VERSION=$(grep '"version"' package.json | sed 's/.*: "\(.*\)".*/\1/')
            echo -e "    ${GREEN}New version: $VERSION${NC}"
        fi
        git add package.json package-lock.json >/dev/null 2>&1
        run_with_spinner "Committing..." git commit -m "chore: Bump version to $VERSION"
        git_push_with_token
        log_step_done

        # Step: Build library
        ((step++))
        echo ""
        echo -e "${BOLD}${BLUE}[$step/$TOTAL_STEPS]${NC} ${BOLD}BUILD LIBRARY${NC}"
        log_step_start
        run_with_spinner "Building library for npm..." npm run build:lib
        log_step_done

        # Step: Publish + Build Core (PARALLEL)
        ((step++))
        echo ""
        echo -e "${BOLD}${BLUE}[$step/$TOTAL_STEPS]${NC} ${BOLD}PUBLISH + BUILD CORE${NC} ${DIM}(parallel)${NC}"
        log_step_start

        local publish_log=$(mktemp)
        local build_log=$(mktemp)
        npm publish --access public > "$publish_log" 2>&1 &
        local publish_pid=$!
        npm run build > "$build_log" 2>&1 &
        local build_pid=$!

        run_parallel "Publishing to npm" "$publish_pid" "$publish_log" \
                     "Building core" "$build_pid" "$build_log"
        log_step_done
    else
        # No bump — just sync and build core
        ((step++))
        echo -e "${BOLD}${BLUE}[$step/$TOTAL_STEPS]${NC} ${BOLD}SYNC${NC}"
        log_step_start
        git remote prune origin >/dev/null 2>&1
        run_with_spinner "Pulling latest..." git pull --rebase --autostash
        VERSION=$(grep '"version"' package.json | sed 's/.*: "\(.*\)".*/\1/')
        log_step_done

        ((step++))
        echo ""
        echo -e "${BOLD}${BLUE}[$step/$TOTAL_STEPS]${NC} ${BOLD}BUILD CORE${NC}"
        log_step_start
        run_with_spinner "Building app..." npm run build
        log_step_done
    fi

    # Step: Upload Core + Prepare Client (PARALLEL)
    ((step++))
    echo ""
    local upload_method="scp"
    $USE_RSYNC && upload_method="rsync"
    echo -e "${BOLD}${BLUE}[$step/$TOTAL_STEPS]${NC} ${BOLD}UPLOAD CORE + PREPARE CLIENT${NC} ${DIM}(parallel, $upload_method)${NC}"
    log_step_start

    cd "$CLIENT_DIR"
    git checkout KIWI/develop >/dev/null 2>&1
    git remote prune origin >/dev/null 2>&1
    git pull --quiet >/dev/null 2>&1
    if $do_bump; then
        # Bumped core — force client to use the new version
        local client_current=$(grep '"@nvest-solutions/insurance-core"' package.json | sed 's/.*"\^*\([0-9]*\.[0-9]*\.[0-9]*\)".*/\1/')
        echo -e "    ${CYAN}Updating core: v$client_current → v$VERSION${NC}"
        sed -i "s/\"@nvest-solutions\/insurance-core\": \"^[0-9]*\.[0-9]*\.[0-9]*\"/\"@nvest-solutions\/insurance-core\": \"^$VERSION\"/" package.json
    else
        # No bump — optionally check if client needs a version update from npm
        case "$OPT_CHECK" in
            yes) check_client_core_version ;;
            no)  echo -e "    ${DIM}Skipping version check${NC}" ;;
            *)
                echo -n -e "    Check & update client core version? [Y/n]: "
                read -r response
                if [[ ! "$response" =~ ^[Nn]$ ]]; then
                    check_client_core_version
                else
                    echo -e "    ${DIM}Skipping version check${NC}"
                fi
                ;;
        esac
    fi

    local upload_log=$(mktemp)
    local install_log=$(mktemp)
    cd "$CORE_DIR"
    upload_core > "$upload_log" 2>&1 &
    local upload_pid=$!
    cd "$CLIENT_DIR"
    npm install > "$install_log" 2>&1 &
    local install_pid=$!

    run_parallel "Uploading core" "$upload_pid" "$upload_log" \
                 "Installing client deps" "$install_pid" "$install_log"
    log_step_done

    # Step: Build Client
    ((step++))
    echo ""
    echo -e "${BOLD}${BLUE}[$step/$TOTAL_STEPS]${NC} ${BOLD}BUILD CLIENT${NC}"
    log_step_start
    run_with_spinner "Building client app..." npm run build
    log_step_done

    # Step: Upload Client + Git Commit
    ((step++))
    echo ""
    echo -e "${BOLD}${BLUE}[$step/$TOTAL_STEPS]${NC} ${BOLD}UPLOAD CLIENT${NC}"
    log_step_start
    if $do_bump; then
        git add package.json package-lock.json >/dev/null 2>&1
        git commit -m "chore: Update insurance-core to $VERSION" >/dev/null 2>&1
        git_push_with_token
    fi
    run_upload_with_spinner "Uploading to server..." upload_client
    log_step_done

    local deploy_end=$(date +%s)
    local total_duration=$((deploy_end - deploy_start))
    local total_fmt=$(format_duration $total_duration)

    echo ""
    echo -e "${GREEN}+----------------------------------------------------------+${NC}"
    echo -e "${GREEN}|${NC}  ${ICON_DONE} ${BOLD}DEPLOY COMPLETE${NC} in ${BOLD}$total_fmt${NC}"
    echo -e "${GREEN}+----------------------------------------------------------+${NC}"
    echo "    Core:   v$VERSION"
    echo "    Client: v$VERSION"
    echo "    Server: $SFTP_HOST"
    echo ""

    notify "Deploy Complete" "Core + Client v$VERSION deployed in $total_fmt" "success"

    cd "$CORE_DIR"
}

# === Quick Deploy (skip npm publish) ===
deploy_quick() {
    clean_dist "$CORE_DIR"
    clean_dist "$CLIENT_DIR"
    local TOTAL_STEPS=4
    local deploy_start=$(date +%s)
    local start_timestamp=$(date '+%Y-%m-%d %H:%M:%S')

    echo ""
    echo -e "${CYAN}+----------------------------------------------------------+${NC}"
    echo -e "${CYAN}|${NC}  ${BOLD}DEPLOY${NC}: Quick (Core + Client, no npm publish)"
    echo -e "${CYAN}+----------------------------------------------------------+${NC}"
    echo -e "${DIM}  Started: $start_timestamp${NC}"
    echo -e "${DIM}  Server:  $SFTP_HOST${NC}"
    detect_ssh
    echo ""

    # Step 1: Sync both repos
    echo -e "${BOLD}${BLUE}[1/$TOTAL_STEPS]${NC} ${BOLD}SYNC${NC}"
    log_step_start
    cd "$CORE_DIR"
    git remote prune origin >/dev/null 2>&1
    run_with_spinner "Pulling core..." git pull --rebase
    cd "$CLIENT_DIR"
    git checkout KIWI/develop >/dev/null 2>&1
    git remote prune origin >/dev/null 2>&1
    run_with_spinner "Pulling client..." git pull
    log_step_done

    # Step 2: Build both (PARALLEL)
    echo ""
    echo -e "${BOLD}${BLUE}[2/$TOTAL_STEPS]${NC} ${BOLD}BUILD BOTH${NC} ${DIM}(parallel)${NC}"
    log_step_start

    # Start both builds in background
    local core_log=$(mktemp)
    local client_log=$(mktemp)
    cd "$CORE_DIR"
    npm run build > "$core_log" 2>&1 &
    local core_pid=$!
    cd "$CLIENT_DIR"
    npm run build > "$client_log" 2>&1 &
    local client_pid=$!

    run_parallel "Building core" "$core_pid" "$core_log" \
                 "Building client" "$client_pid" "$client_log"
    log_step_done

    # Step 3: Upload both (PARALLEL)
    echo ""
    local upload_method="scp"
    $USE_RSYNC && upload_method="rsync"
    echo -e "${BOLD}${BLUE}[3/$TOTAL_STEPS]${NC} ${BOLD}UPLOAD BOTH${NC} ${DIM}(parallel, $upload_method)${NC}"
    log_step_start

    # Start both uploads in background
    local core_upload_log=$(mktemp)
    local client_upload_log=$(mktemp)
    cd "$CORE_DIR"
    upload_core > "$core_upload_log" 2>&1 &
    local core_upload_pid=$!
    cd "$CLIENT_DIR"
    upload_client > "$client_upload_log" 2>&1 &
    local client_upload_pid=$!

    run_parallel "Uploading core" "$core_upload_pid" "$core_upload_log" \
                 "Uploading client" "$client_upload_pid" "$client_upload_log"
    log_step_done

    # Step 4: Done
    local deploy_end=$(date +%s)
    local total_duration=$((deploy_end - deploy_start))
    local total_fmt=$(format_duration $total_duration)

    echo ""
    echo -e "${GREEN}+----------------------------------------------------------+${NC}"
    echo -e "${GREEN}|${NC}  ${ICON_DONE} ${BOLD}QUICK DEPLOY COMPLETE${NC} in ${BOLD}$total_fmt${NC}"
    echo -e "${GREEN}+----------------------------------------------------------+${NC}"
    echo -e "${DIM}    Note: No version bump or npm publish${NC}"
    echo ""

    notify "Quick Deploy Complete" "Core + Client deployed in $total_fmt" "success"

    cd "$CORE_DIR"
}

show_version() {
    cd "$CORE_DIR"
    VERSION=$(grep '"version"' package.json | sed 's/.*: "\(.*\)".*/\1/')
    echo -e "Current version: ${GREEN}$VERSION${NC}"
}

show_usage() {
    echo ""
    echo -e "  ${BOLD}Insurance Deploy Script v3.0${NC} ${DIM}(rsync incremental)${NC}"
    echo ""
    echo -e "  ${CYAN}COMMANDS:${NC}"
    echo -e "    deploy ${BOLD}core${NC}        Build + upload core"
    echo -e "                      ${DIM}--bump / --no-bump  (skip prompt)${NC}"
    echo ""
    echo -e "    deploy ${BOLD}client${NC}      Build + upload client"
    echo -e "                      ${DIM}--check / --no-check  (skip prompt)${NC}"
    echo ""
    echo -e "    deploy ${BOLD}all${NC}         ${YELLOW}[FULL]${NC} Build + upload core + client"
    echo -e "                      ${DIM}--bump / --no-bump  (version bump)${NC}"
    echo ""
    echo -e "    deploy ${BOLD}publish${NC}     Force bump + publish to npm + deploy core"
    echo -e "                      ${DIM}--with-client  (also update + deploy client)${NC}"
    echo ""
    echo -e "    deploy ${BOLD}quick${NC}       ${GREEN}[FAST]${NC} Build + upload both, no bump"
    echo ""
    echo -e "    deploy ${BOLD}version${NC}     Show current core version"
    echo ""
    echo -e "    deploy ${BOLD}setup-token${NC} Configure GitHub deploy token (one-time)"
    echo ""
    echo -e "  ${CYAN}PATHS:${NC}"
    echo "    Core:   $CORE_DIR"
    echo "    Client: $CLIENT_DIR"
    echo ""
    echo -e "  ${CYAN}SERVER:${NC}"
    echo "    Core:   $SFTP_HOST:$SFTP_CORE_PATH"
    echo "    Client: $SFTP_HOST:$SFTP_CLIENT_PATH"
    echo ""
}

# === Parse CLI flags ===
for arg in "${@:2}"; do
    case "$arg" in
        --bump)        OPT_BUMP=yes ;;
        --no-bump)     OPT_BUMP=no ;;
        --check)       OPT_CHECK=yes ;;
        --no-check)    OPT_CHECK=no ;;
        --with-client) OPT_WITH_CLIENT=true ;;
    esac
done

# === Pre-flight: check server connectivity ===
case "${1:-}" in
    -h|--help|""|version|setup-token) ;;  # Skip connectivity check for these
    *) check_server_connectivity ;;
esac

# === Main ===
case "${1:-}" in
    quick|q)
        deploy_quick
        ;;
    all)
        deploy_all
        ;;
    publish)
        deploy_publish
        ;;
    core)
        deploy_core
        ;;
    client)
        deploy_client
        ;;
    version)
        show_version
        ;;
    setup-token)
        setup_token
        ;;
    -h|--help|"")
        show_usage
        ;;
    *)
        echo -e "${ICON_FAIL} Unknown command: $1"
        show_usage
        exit 1
        ;;
esac
