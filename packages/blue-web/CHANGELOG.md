# blue-web

## 1.39.0

### Minor Changes

- Quick Look can show a hover card first: wrap a link in `<bl-quick-look-hover-card-trigger>` and put a `<bl-quick-look-trigger>` into `<bl-quick-look-hover-card-content>`. The link stays clickable and isn't covered by the overlay; the Quick Look opens from the button in the card. Without the new parts, Quick Look behaves as before.

## 1.38.0

### Minor Changes

- Quick Look renders its backdrop and content into `document.body` instead of next to the trigger, so they no longer inherit styles (like `font-size`) from the trigger's context or bubble events through its ancestors. Use `container="selector"` on `<bl-quick-look>` to choose another target. **Breaking:** the `blue-quick-look` theme class now belongs on `<bl-quick-look-content>` instead of `<bl-quick-look>`.

## 1.37.1

### Patch Changes

-   - Finally removed deprecated `Utilities` from Blue React because of build problems. Use `utils` from Blue Web instead.
    - Remove transition from Quick Look and animation from Modals when user prefers reduced motion.

## 1.37.0

### Minor Changes

- Migrate Blue Web from Webpack to Vite setup & Introduce new Quick Look composition

## 1.36.3

### Patch Changes

- Update Bootstrap to 5.3.9

## 1.36.2

### Patch Changes

- Improve the structure and styling of the collapse component to enhance functionality and user experience. The changes include adjustments to the component's layout and visual behavior.

## 1.36.1

### Patch Changes

- Design tweaks for icon buttons and underline tabs.

## 1.36.0

### Minor Changes

- Instead of setting root font-size to 14px, I set it to $font-size-base. This solves conflicts with other component libraries. Adjusting also some other relevant variables.

## 1.35.2

### Patch Changes

- Change font weight of `.blue-label` to 500.

## 1.35.1

### Patch Changes

-   - Increase layout body border radius.
    - Change `.blue-label` style.
    - Apply `.blue-label` style to DevExpress Grid column captions.

## 1.35.0

### Minor Changes

- Enhance the user interface by updating styles and components to improve layout and interactivity, addressing various visual inconsistencies and ensuring a more cohesive design.

    - `.blue-collapse-chevron` direction behavior changed and to be consistent with the one of accordions. When closed, the chevron now points down, when open it points up. Before when closed it pointed to the right, when closed it pointed down. This is a relevant change for depending projects. Chevron icon has to be updated there.
    - SVG icons now have a minimal size of 16px.
    - Updated Bootstrap SCSS variables. Reduced paddings for input and buttons. Also updated border radii.
    - DevExpress paddings now use Bootstrap SCSS variables.
    - Reduced Menu Item visual padding to 1px.

## 1.34.0

### Minor Changes

- Read View component CSS variables for padding x and padding y separated.

## 1.33.0

### Minor Changes

- Enhance Read View Web Component with new default styles and styling options (CSS variables). Also changed border radii a bit.

## 1.32.2

### Patch Changes

- Added style options for Web Component `bl-read-view` by adding CSS part `presentation` and CSS variable `--blue-read-view-bg`.

## 1.32.1

### Patch Changes

- Improved styling for inspector.

## 1.32.0

### Minor Changes

- [`559fa8b`](https://github.com/bruegmann/blue/commit/559fa8bfe81289fde2395cce924bd4be37168ff3) Thanks [@lgk-bsw](https://github.com/lgk-bsw)! - Introducing the new Inspector experience

- Add new Accordion component that utilizes HTML details elements for collapsible content.

## 1.31.0

### Minor Changes

- Introducing the new Inspector experience
