import { dialog, type DialogApi } from "@ui-sdk/core/dialog"
import { hoverCard } from "@ui-sdk/core/hover-card"
import { createParts, wrappedButton, type DialogEvents, type UiDialogElement } from "@ui-sdk/web"

export type QuickLookElement<Payload = unknown> = UiDialogElement<Payload>
export type QuickLookEvents<Payload = unknown> = DialogEvents<Payload>

const instances = new Map<HTMLElement, DialogApi>()
const returnTargets = new WeakMap<HTMLElement, HTMLElement>()
const contents = new WeakMap<HTMLElement, HTMLElement>()
const owners = new WeakMap<HTMLElement, HTMLElement>()

function ownedPart(root: HTMLElement, selector: string): HTMLElement | undefined {
    return [...root.querySelectorAll<HTMLElement>(selector)].find((part) => part.closest("bl-quick-look") === root)
}

function hoverCardOf(root: HTMLElement): (HTMLElement & { api?: { close: () => boolean } }) | undefined {
    return ownedPart(root, "bl-quick-look-hover-card")
}

function hoverCardLink(root: HTMLElement): HTMLElement | undefined {
    const card = hoverCardOf(root)
    const trigger =
        card &&
        [...card.querySelectorAll<HTMLElement>("bl-quick-look-hover-card-trigger")].find(
            (part) => part.closest("bl-quick-look-hover-card") === card
        )
    return (trigger && wrappedButton(trigger)) ?? undefined
}

function inHoverCard(trigger: HTMLElement): boolean {
    return trigger.closest("bl-quick-look-hover-card-content") !== null
}

function contentOf(root: HTMLElement): HTMLElement | undefined {
    return contents.get(root) ?? ownedPart(root, "bl-quick-look-content")
}

function portalTarget(root: HTMLElement): Element | DocumentFragment {
    const tree = root.getRootNode()
    const selector = root.getAttribute("container")
    if (selector) {
        const scope = tree instanceof ShadowRoot || tree instanceof Document ? tree : root.ownerDocument
        const target = scope.querySelector(selector) ?? root.ownerDocument.querySelector(selector)
        if (target) return target
    }
    return tree instanceof ShadowRoot ? tree : root.ownerDocument.body
}

function bindHover(root: HTMLElement, api: DialogApi): () => void {
    const document = root.ownerDocument
    const listeners = new AbortController()
    const options = { signal: listeners.signal }
    let openTimer: ReturnType<typeof setTimeout> | undefined
    let closeTimer: ReturnType<typeof setTimeout> | undefined
    let hoverOpen = false
    let blockedUntilExit = false
    let triggerBounds: DOMRect | undefined
    let pointer: Pick<PointerEvent, "clientX" | "clientY"> | undefined

    instances.set(root, api)

    const containsPoint = (rect: DOMRect | undefined, point: Pick<PointerEvent, "clientX" | "clientY">) =>
        rect !== undefined &&
        point.clientX >= rect.left &&
        point.clientX <= rect.right &&
        point.clientY >= rect.top &&
        point.clientY <= rect.bottom

    const eventPart = (event: Event, selector: string): HTMLElement | undefined => {
        const target = event.target
        if (!(target instanceof Element)) return
        const part = target.closest<HTMLElement>(selector)
        if (part?.closest("bl-quick-look") === root) return part
    }

    const anyOpen = () =>
        [...instances].some(([element, instance]) => element.ownerDocument === document && instance.isOpen())

    const cancelOpen = () => {
        clearTimeout(openTimer)
        openTimer = undefined
    }

    const cancelClose = () => {
        clearTimeout(closeTimer)
        closeTimer = undefined
    }

    const activate = () => {
        cancelOpen()
        cancelClose()
        hoverOpen = false
    }

    const scheduleClose = () => {
        if (!hoverOpen || closeTimer !== undefined) return
        closeTimer = setTimeout(() => {
            closeTimer = undefined
            if (hoverOpen) api.close()
        }, 250)
    }

    root.addEventListener(
        "pointerover",
        (event) => {
            if (event.pointerType !== "mouse" || blockedUntilExit || anyOpen()) return
            const trigger = eventPart(event, "bl-quick-look-trigger")
            if (!trigger) return
            const button = wrappedButton(trigger)
            if (!button) throw new Error("Quick Look trigger requires a native button or link.")
            if (event.relatedTarget instanceof Node && button.contains(event.relatedTarget)) return
            if (button.matches(':disabled, [aria-disabled="true"]')) return

            pointer = event
            cancelOpen()
            triggerBounds = button.getBoundingClientRect()
            openTimer = setTimeout(() => {
                openTimer = undefined
                if (
                    !button.isConnected ||
                    button.closest("bl-quick-look") !== root ||
                    button.matches(':disabled, [aria-disabled="true"]') ||
                    anyOpen()
                )
                    return
                if (!contentOf(root)) {
                    throw new Error("Quick Look requires a bl-quick-look-content part.")
                }
                // The modal covers the trigger, so preserve its hit region before opening.
                triggerBounds = button.getBoundingClientRect()
                returnTargets.set(root, (inHoverCard(trigger) && hoverCardLink(root)) || button)
                hoverOpen = true
                api.setOpen(true)
                if (!api.isOpen()) hoverOpen = false
            }, 500)
        },
        options
    )

    root.addEventListener(
        "pointerout",
        (event) => {
            const trigger = eventPart(event, "bl-quick-look-trigger")
            const button = trigger && wrappedButton(trigger)
            if (button && !(event.relatedTarget instanceof Node && button.contains(event.relatedTarget))) cancelOpen()
        },
        options
    )

    root.addEventListener(
        "click",
        (event) => {
            const trigger = eventPart(event, "bl-quick-look-trigger")
            if (!trigger) return
            // The hover card closes when the modal opens, so focus returns to its link instead.
            const link = inHoverCard(trigger) ? hoverCardLink(root) : undefined
            if (link) returnTargets.set(root, link)
            else returnTargets.delete(root)
            activate()
        },
        { ...options, capture: true }
    )

    for (const type of ["pointerdown", "keydown"]) {
        document.addEventListener(
            type,
            (event) => {
                if (event.target instanceof Node && contentOf(root)?.contains(event.target)) activate()
            },
            { ...options, capture: true }
        )
    }

    document.addEventListener(
        "pointermove",
        (event) => {
            if (event.pointerType !== "mouse") return
            pointer = event
            const overTrigger = containsPoint(triggerBounds, event)
            if (!overTrigger) blockedUntilExit = false
            if (!hoverOpen) return
            const content = contentOf(root)
            if (overTrigger || containsPoint(content?.getBoundingClientRect(), event)) cancelClose()
            else scheduleClose()
        },
        { ...options, capture: true }
    )

    document.addEventListener(
        "pointerout",
        (event) => {
            if (event.relatedTarget !== null) return
            pointer = undefined
            blockedUntilExit = false
            cancelOpen()
            scheduleClose()
        },
        options
    )

    root.addEventListener(
        "openchange",
        () => {
            cancelOpen()
            cancelClose()
            queueMicrotask(() => {
                if (listeners.signal.aborted) return
                if (api.isOpen()) {
                    hoverCardOf(root)?.api?.close()
                    return
                }
                hoverOpen = false
                blockedUntilExit = pointer !== undefined && containsPoint(triggerBounds, pointer)
            })
        },
        options
    )

    return () => {
        listeners.abort()
        activate()
        instances.delete(root)
        returnTargets.delete(root)
        contents.delete(root)
    }
}

const parts = createParts(dialog, {
    root: {
        tag: "bl-quick-look",
        display: "contents",
        state: {
            open: {
                get: (api) => api.isOpen(),
                set: (api, value: boolean) => api.setOpen(value)
            }
        },
        api: ["isOpen", "setOpen", "open", "close", "toggle", "getPayload", "focus"],
        render: (root, instance) => bindHover(root, instance.api),
        // Rendering in place would inherit the trigger's styles and bubble events through its ancestors.
        portal: {
            slots: ["backdrop", "content"],
            container: (root, part) => {
                if (part.slot === "content") {
                    contents.set(root, part.el)
                    owners.set(part.el, root)
                }
                return portalTarget(root)
            }
        }
    },
    trigger: { tag: "bl-quick-look-trigger", target: wrappedButton, display: "contents" },
    backdrop: "bl-quick-look-backdrop",
    content: {
        tag: "bl-quick-look-content",
        context: (content) => {
            const root = owners.get(content) ?? content.closest<HTMLElement>("bl-quick-look")
            return {
                finalFocus: () => {
                    if (!root) return
                    const trigger = ownedPart(root, "bl-quick-look-trigger")
                    return returnTargets.get(root) ?? (trigger && wrappedButton(trigger))
                }
            }
        }
    },
    title: "bl-quick-look-title",
    description: "bl-quick-look-description",
    close: { tag: "bl-quick-look-close", target: wrappedButton, display: "contents" }
})

export const {
    Root: QuickLook,
    Trigger: QuickLookTrigger,
    Backdrop: QuickLookBackdrop,
    Content: QuickLookContent,
    Title: QuickLookTitle,
    Description: QuickLookDescription,
    Close: QuickLookClose
} = parts

const hoverCardParts = createParts(hoverCard, {
    root: {
        tag: "bl-quick-look-hover-card",
        display: "contents",
        state: {
            open: {
                get: (api) => api.isOpen(),
                set: (api, value: boolean) => api.setOpen(value)
            }
        },
        api: ["isOpen", "setOpen", "open", "close", "toggle", "focus"],
        render: (card) => {
            if (!card.hasAttribute("delay")) card.setAttribute("delay", "300")
        }
    },
    trigger: { tag: "bl-quick-look-hover-card-trigger", target: wrappedButton, display: "contents" },
    content: {
        tag: "bl-quick-look-hover-card-content",
        render: (content) => {
            if (!content.hasAttribute("side")) content.setAttribute("side", "right")
        }
    },
    arrow: "bl-quick-look-hover-card-arrow"
})

export const {
    Root: QuickLookHoverCard,
    Trigger: QuickLookHoverCardTrigger,
    Content: QuickLookHoverCardContent,
    Arrow: QuickLookHoverCardArrow
} = hoverCardParts

declare global {
    interface HTMLElementTagNameMap {
        "bl-quick-look": QuickLookElement
        "bl-quick-look-trigger": HTMLElement
        "bl-quick-look-backdrop": HTMLElement
        "bl-quick-look-content": HTMLElement
        "bl-quick-look-title": HTMLElement
        "bl-quick-look-description": HTMLElement
        "bl-quick-look-close": HTMLElement
        "bl-quick-look-hover-card": HTMLElement
        "bl-quick-look-hover-card-trigger": HTMLElement
        "bl-quick-look-hover-card-content": HTMLElement
        "bl-quick-look-hover-card-arrow": HTMLElement
    }
}
