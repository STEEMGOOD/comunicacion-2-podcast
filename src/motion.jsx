import { createElement, forwardRef, useEffect, useMemo, useRef, useState } from 'react'

const motionKeys = new Set([
  'initial', 'animate', 'whileInView', 'whileHover', 'whileTap', 'viewport', 'transition',
])

function motionStyle(values = {}) {
  const { x, y, scale, scaleX, scaleY, rotate, ...rest } = values
  const transforms = []
  if (x !== undefined) transforms.push(`translateX(${typeof x === 'number' ? `${x}px` : x})`)
  if (y !== undefined) transforms.push(`translateY(${typeof y === 'number' ? `${y}px` : y})`)
  if (scale !== undefined) transforms.push(`scale(${scale})`)
  if (scaleX !== undefined) transforms.push(`scaleX(${scaleX})`)
  if (scaleY !== undefined) transforms.push(`scaleY(${scaleY})`)
  if (rotate !== undefined) transforms.push(`rotate(${typeof rotate === 'number' ? `${rotate}deg` : rotate})`)
  if (transforms.length) rest.transform = transforms.join(' ')
  return rest
}

function mergeMotionStyles(...styles) {
  const merged = Object.assign({}, ...styles.filter(Boolean))
  return motionStyle(merged)
}

function createMotionComponent(tag) {
  return forwardRef(function MotionComponent(props, forwardedRef) {
    const {
      initial,
      animate,
      whileInView,
      whileHover,
      whileTap,
      viewport,
      transition = {},
      style,
      ...domProps
    } = props
    const localRef = useRef(null)
    const [entered, setEntered] = useState(!initial)
    const [hovered, setHovered] = useState(false)
    const [pressed, setPressed] = useState(false)

    useEffect(() => {
      const node = localRef.current
      if (!node) return

      if (whileInView) {
        const observer = new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting) {
            setEntered(true)
            if (viewport?.once !== false) observer.disconnect()
          } else if (viewport?.once === false) {
            setEntered(false)
          }
        }, { threshold: 0.12, rootMargin: viewport?.margin || '0px' })
        observer.observe(node)
        return () => observer.disconnect()
      }

      const frame = requestAnimationFrame(() => setEntered(true))
      return () => cancelAnimationFrame(frame)
    }, [whileInView, viewport?.margin, viewport?.once])

    const target = entered ? (whileInView || animate || {}) : (initial || {})
    const interactive = pressed ? whileTap : hovered ? whileHover : null
    const duration = transition.duration ?? (transition.type === 'spring' ? .65 : .55)
    const delay = transition.delay ?? 0
    const finalStyle = mergeMotionStyles(style, target, interactive)
    finalStyle.transition = `opacity ${duration}s ease ${delay}s, transform ${duration}s cubic-bezier(.2,.75,.25,1) ${delay}s`

    const setRefs = node => {
      localRef.current = node
      if (typeof forwardedRef === 'function') forwardedRef(node)
      else if (forwardedRef) forwardedRef.current = node
    }

    for (const key of motionKeys) delete domProps[key]

    return createElement(tag, {
      ...domProps,
      ref: setRefs,
      style: finalStyle,
      onMouseEnter: event => { setHovered(true); props.onMouseEnter?.(event) },
      onMouseLeave: event => { setHovered(false); setPressed(false); props.onMouseLeave?.(event) },
      onPointerDown: event => { setPressed(true); props.onPointerDown?.(event) },
      onPointerUp: event => { setPressed(false); props.onPointerUp?.(event) },
    })
  })
}

export const motion = new Proxy({}, {
  get(target, tag) {
    if (!target[tag]) target[tag] = createMotionComponent(tag)
    return target[tag]
  },
})

export function useScroll() {
  const [scrollYProgress, setProgress] = useState(0)

  useEffect(() => {
    const update = () => {
      const available = document.documentElement.scrollHeight - window.innerHeight
      setProgress(available > 0 ? Math.min(1, window.scrollY / available) : 0)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return { scrollYProgress }
}

export function useSpring(value) {
  return useMemo(() => value, [value])
}
