# Frontend Performance Skill

**Load this skill when:** Writing any frontend code — components, hooks, pages, styles, state management. This skill ensures all output follows performance best practices across Tailwind CSS, React, JavaScript, and browser rendering.

---

## 1. Tailwind CSS Performance

### Transitions — NEVER use `transition-all`

`transition-all` transitions **every** CSS property on hover, including layout-triggering ones (width, height, padding, margin). This causes the browser to recalculate layout on every frame.

| Need                    | Use                                                               | Why                                |
| ----------------------- | ----------------------------------------------------------------- | ---------------------------------- |
| Color/bg changes        | `transition-colors`                                               | Only transitions color properties  |
| Opacity changes         | `transition-opacity`                                              | Only transitions opacity           |
| Scale/translate/rotate  | `transition-transform`                                            | GPU-accelerated, no layout         |
| Shadow changes          | `transition-shadow`                                               | Only transitions box-shadow        |
| Multiple specific props | `transition-[transform,box-shadow]`                               | Only listed properties             |
| Width/left/padding anim | `transition-[width]`, `transition-[left]`, `transition-[padding]` | Single layout prop is acceptable   |
| Max-height collapse     | `transition-[max-height]`                                         | For accordion/collapsible sections |

**Rule:** Identify which properties actually change on hover/state, then transition only those.

### Blur — Avoid on interactive/overlay elements

| Pattern                                        | Problem                                                     | Fix                                                                                    |
| ---------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `backdrop-blur-*` on overlays/headers          | Forces GPU compositing layer, expensive repaint every frame | Use solid semi-transparent bg: `bg-white/95` instead of `bg-white/80 backdrop-blur-sm` |
| `backdrop-blur-*` on modals/glass cards        | Same compositing cost, multiplied per modal                 | Use `bg-white/95 dark:bg-slate-800/95`                                                 |
| `blur-3xl` / `blur-2xl` on decorative elements | Large blur radius on big elements is extremely expensive    | Remove blur, use plain opacity colors: `bg-primary-400/20`                             |
| `backdrop-blur-*` on mobile overlays           | Mobile GPUs struggle with compositing                       | Remove entirely, use `bg-black/50`                                                     |

**When blur IS acceptable:** Small, static, non-interactive decorative elements (e.g., a tiny 16px badge glow). Never on elements that repaint on scroll/hover.

### Shadows on hover

`hover:shadow-*` triggers paint on hover. Acceptable for individual cards/buttons, but problematic in:

- Long lists/tables (100+ items)
- Virtualized scroll containers
- Elements that re-render frequently

**Technique:** For lists, apply hover shadow only to the hovered row via CSS `:hover`, not via React state.

### Other CSS gotchas

| Anti-pattern                                             | Fix                                                                         |
| -------------------------------------------------------- | --------------------------------------------------------------------------- |
| `will-change-*` on many elements                         | Only use on elements that actually animate, remove after animation          |
| Large `box-shadow` spread on many elements               | Reduce shadow complexity or use `filter: drop-shadow()`                     |
| `overflow-hidden` + `border-radius` on scroll containers | Forces compositing — use `overflow-hidden` only where needed                |
| Complex gradients on hover                               | Gradients are painted, not composited — keep simple on interactive elements |

---

## 2. React Performance

### Re-renders — The #1 performance killer

| Anti-pattern                           | Fix                                                 | Why                                            |
| -------------------------------------- | --------------------------------------------------- | ---------------------------------------------- |
| `watch()` with no args                 | `watch('fieldName')` or `useWatch({ name: [...] })` | No-arg watch re-renders on **every keystroke** |
| `const formData = watch()`             | `getValues()` in handlers, `useWatch` for UI        | Same as above                                  |
| Inline object/array literals as props  | Extract to `useMemo` or module-level constant       | New reference every render → child re-renders  |
| Inline arrow functions as props        | `useCallback` or extract to named function          | New reference every render                     |
| Context value = new object each render | `useMemo` the context value                         | All consumers re-render                        |
| State stored too high                  | Move state closer to where it's used                | Fewer components re-render                     |

### Memoization — Use strategically

| Technique                      | When to use                                                           |
| ------------------------------ | --------------------------------------------------------------------- |
| `React.memo(Component)`        | Component receives stable props but parent re-renders often           |
| `useMemo(computation, [deps])` | Expensive computation (filtering, sorting, transforming large arrays) |
| `useCallback(fn, [deps])`      | Function passed as prop to memoized children                          |
| **Don't memo**                 | Simple components, components that always get new props anyway        |

### Lists & Virtualization

| Pattern                            | Rule                                           |
| ---------------------------------- | ---------------------------------------------- |
| Key prop                           | Never use array index as key — use stable IDs  |
| Long lists (50+ items)             | Consider `react-window` or `@tanstack/virtual` |
| Filtering/sorting                  | `useMemo` the filtered/sorted result           |
| Inline `.map()` with complex items | Extract item component, wrap with `React.memo` |

### React Query (Server State)

| Pattern     | Rule                                                                                     |
| ----------- | ---------------------------------------------------------------------------------------- |
| `staleTime` | Set appropriate staleTime to avoid unnecessary refetches (default is 0)                  |
| `select`    | Use `select` to derive/transform data — prevents re-renders when raw data hasn't changed |
| `enabled`   | Use `enabled: false` to prevent queries from running until dependencies are ready        |
| Polling     | Use `refetchInterval` instead of manual `setInterval` + `refetch()`                      |

### Component Structure

| Rule                             | Detail                                                                                          |
| -------------------------------- | ----------------------------------------------------------------------------------------------- |
| Components < 200 lines           | Split large components — smaller = fewer re-renders per component                               |
| Logic in hooks, UI in components | Hooks can be memoized independently                                                             |
| Conditional rendering            | Use early returns, not nested ternaries — cleaner and sometimes avoids mounting unused branches |
| Lazy loading                     | `React.lazy()` for route-level code splitting; heavy components behind user interaction         |

---

## 3. JavaScript Performance

### Data Structures — Use the right one

| Need                  | Bad                                             | Good                                   | Why                                 |
| --------------------- | ----------------------------------------------- | -------------------------------------- | ----------------------------------- |
| Check if value exists | `array.includes(x)` in a loop                   | `new Set(array).has(x)`                | O(1) vs O(n) lookup                 |
| Find item by ID       | `array.find(item => item.id === id)` in a loop  | `new Map(array.map(i => [i.id, i]))`   | O(1) vs O(n) lookup                 |
| Unique values         | `array.filter((v, i, a) => a.indexOf(v) === i)` | `[...new Set(array)]`                  | O(n) vs O(n²)                       |
| Frequent add/delete   | Array with `splice`                             | `Set` or `Map`                         | O(1) add/delete vs O(n) splice      |
| Key-value lookups     | Object with string keys                         | `Map` (if keys are dynamic/non-string) | Better perf for frequent add/delete |

**Rule:** If you're doing lookups inside a loop or on every render, convert to Set/Map first.

### Array operations

| Anti-pattern                                        | Fix                                                          |
| --------------------------------------------------- | ------------------------------------------------------------ |
| Chaining `.filter().map().reduce()` on large arrays | Single `.reduce()` or `for` loop                             |
| `array.find()` inside `.map()` or `.forEach()`      | Build a Map/Set first, then look up                          |
| Spreading large arrays `[...bigArray, newItem]`     | Consider `push` + new reference only when needed             |
| `JSON.parse(JSON.stringify(obj))` for deep clone    | `structuredClone(obj)` (modern) or targeted shallow copies   |
| `Object.keys(obj).length === 0`                     | Check first key: `for (const _ in obj) return false` pattern |

### Event Handlers

| Pattern                 | Rule                                                                           |
| ----------------------- | ------------------------------------------------------------------------------ |
| Scroll/resize handlers  | Always debounce or throttle (use `lodash/debounce` or `requestAnimationFrame`) |
| Input handlers (search) | Debounce by 200-300ms before triggering API calls                              |
| Window event listeners  | Add in `useEffect`, clean up on unmount — never add without removing           |

### Async operations

| Pattern                        | Rule                                                           |
| ------------------------------ | -------------------------------------------------------------- |
| Sequential independent fetches | `Promise.all([fetch1(), fetch2()])` — parallel, not sequential |
| Error handling in loops        | Don't `try/catch` inside tight loops — batch operations        |
| Unnecessary `await`            | Don't `await` if you don't need the result before continuing   |

---

## 4. Browser Rendering Pipeline

Understanding the pipeline: **JS → Style → Layout → Paint → Composite**

### Layout thrashing

Reading layout properties (offsetHeight, getBoundingClientRect) after writing styles forces synchronous layout recalculation.

```typescript
// BAD — layout thrash
element.style.width = '100px'
const height = element.offsetHeight // forces layout
element.style.height = height + 'px' // forces layout again

// GOOD — batch reads, then batch writes
const height = element.offsetHeight // read first
element.style.width = '100px' // write
element.style.height = height + 'px' // write
```

### Property cost tiers

| Tier                       | Properties                                                         | Cost                         |
| -------------------------- | ------------------------------------------------------------------ | ---------------------------- |
| Composite only (cheapest)  | `transform`, `opacity`, `filter`                                   | GPU-handled, no layout/paint |
| Paint only                 | `color`, `background`, `box-shadow`, `border-color`                | Repaint but no layout        |
| Layout + Paint (expensive) | `width`, `height`, `padding`, `margin`, `top`, `left`, `font-size` | Full recalculation           |
| Super expensive            | `blur()`, `backdrop-filter`, large `box-shadow`                    | Per-pixel computation        |

**Rule:** Animate only composite-tier properties when possible. If you must animate layout properties, transition only one at a time.

### Compositing layers

Each `backdrop-filter`, `will-change`, `transform: translateZ(0)`, or `filter: blur()` creates a new compositing layer. Too many layers = GPU memory pressure, especially on mobile.

---

## 5. Quick Reference — Code Review Checklist

Before submitting any frontend code, verify:

- [ ] No `transition-all` — use targeted transitions
- [ ] No `backdrop-blur` on overlays, headers, modals, or sidebars
- [ ] No large `blur-*` on decorative elements
- [ ] No `watch()` without arguments in React Hook Form
- [ ] No inline object/array/function literals passed as props to memoized components
- [ ] Set/Map used for lookups instead of array.find/includes in loops
- [ ] Scroll/resize handlers are debounced or throttled
- [ ] Independent async operations use `Promise.all`
- [ ] Long lists consider virtualization
- [ ] React Query has appropriate `staleTime`
- [ ] No array index as key in `.map()`
- [ ] `useMemo`/`useCallback` on expensive computations and callback props
