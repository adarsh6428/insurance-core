# Visual Companion Guide

A browser-based companion for showing mockups, diagrams, and visual options during brainstorming.

## Setup

Start a local HTTP server to serve visual content:

```bash
# Create a temporary directory for visuals
mkdir -p /tmp/brainstorm-visuals
cd /tmp/brainstorm-visuals

# Start a simple HTTP server
npx http-server -p 3333 --cors
```

## The Loop

1. **Decide if visual** — Would the user understand this better by seeing it than reading it?
2. **Create the visual** — Write HTML/CSS to the temp directory
3. **Show it** — Open in browser, take screenshot if needed
4. **Get feedback** — Iterate on the visual based on user input

## CSS Classes

Use utility-first CSS (Tailwind CDN or inline styles) for rapid prototyping:

```html
<script src="https://cdn.tailwindcss.com"></script>
```

## When to Use Visuals

- Layout comparisons (side-by-side options)
- Wireframes and mockups
- Architecture diagrams
- Data flow diagrams
- Component hierarchy visualizations

## When NOT to Use Visuals

- Simple text questions
- Yes/no decisions
- Conceptual discussions
- Scope/priority decisions

## Events Format

When showing multiple options, present them as:

```html
<div class="grid grid-cols-2 gap-4">
    <div class="border p-4 rounded">
        <h3>Option A: [Name]</h3>
        <!-- Visual content -->
    </div>
    <div class="border p-4 rounded">
        <h3>Option B: [Name]</h3>
        <!-- Visual content -->
    </div>
</div>
```

## Design Tips

- Keep mockups low-fidelity — wireframe style, not pixel-perfect
- Use consistent colors to indicate interactive elements
- Label everything clearly
- Show state transitions when relevant

## Cleanup

Remove temporary files when brainstorming session ends:

```bash
rm -rf /tmp/brainstorm-visuals
```
