"use client";

import { createElement, type ComponentType } from "react";
import dynamic from "next/dynamic";

/**
 * Every demo by component name. Each is imported dynamically from this client
 * module, so a page loads the code for the demo it shows and not for the whole
 * library. (From a server module, Next.js puts them all in one bundle.)
 */
const demos: Record<string, ComponentType> = {
  "activity-feed": dynamic(() => import("./activity-feed")),
  avatar: dynamic(() => import("./avatar")),
  badge: dynamic(() => import("./badge")),
  button: dynamic(() => import("./button")),
  card: dynamic(() => import("./card")),
  "cta-banner": dynamic(() => import("./cta-banner")),
  faq: dynamic(() => import("./faq")),
  "feature-grid": dynamic(() => import("./feature-grid")),
  hero: dynamic(() => import("./hero")),
  input: dynamic(() => import("./input")),
  "logo-cloud": dynamic(() => import("./logo-cloud")),
  navbar: dynamic(() => import("./navbar")),
  pricing: dynamic(() => import("./pricing")),
  progress: dynamic(() => import("./progress")),
  "site-footer": dynamic(() => import("./site-footer")),
  "stat-card": dynamic(() => import("./stat-card")),
  switch: dynamic(() => import("./switch")),
  "tool-calls": dynamic(() => import("./tool-calls")),
  "prompt-composer": dynamic(() => import("./prompt-composer")),
  "testimonial-wall": dynamic(() => import("./testimonial-wall")),
  "bar-chart": dynamic(() => import("./bar-chart")),
  "line-chart": dynamic(() => import("./line-chart")),
  "data-grid": dynamic(() => import("./data-grid")),
  "conversion-funnel": dynamic(() => import("./conversion-funnel")),
  "integration-grid": dynamic(() => import("./integration-grid")),
  "case-study": dynamic(() => import("./case-study")),
  "data-chat": dynamic(() => import("./data-chat")),
  "approval-queue": dynamic(() => import("./approval-queue")),
  "booking-calendar": dynamic(() => import("./booking-calendar")),
  "invoice-table": dynamic(() => import("./invoice-table")),
  "client-portal": dynamic(() => import("./client-portal")),
  "contact-record": dynamic(() => import("./contact-record")),
  "deal-pipeline": dynamic(() => import("./deal-pipeline")),
  inbox: dynamic(() => import("./inbox")),
  "lead-capture-form": dynamic(() => import("./lead-capture-form")),
  "workflow-builder": dynamic(() => import("./workflow-builder")),
  "automation-run-log": dynamic(() => import("./automation-run-log")),
  "toast-stack": dynamic(() => import("./toast-stack")),
  "app-shell": dynamic(() => import("./app-shell")),
  tabs: dynamic(() => import("./tabs")),
  "dropdown-menu": dynamic(() => import("./dropdown-menu")),
  tooltip: dynamic(() => import("./tooltip")),
  dialog: dynamic(() => import("./dialog")),
  "command-dialog": dynamic(() => import("./command-dialog")),
  "settings-layout": dynamic(() => import("./settings-layout")),
  "auth-form": dynamic(() => import("./auth-form")),
  select: dynamic(() => import("./select")),
  "date-picker": dynamic(() => import("./date-picker")),
  "file-upload": dynamic(() => import("./file-upload")),
  "multi-step-form": dynamic(() => import("./multi-step-form")),
  // Motion: 3D cards and objects
  "tilt-card": dynamic(() => import("./tilt-card")),
  "flip-card": dynamic(() => import("./flip-card")),
  "card-stack": dynamic(() => import("./card-stack")),
  "holographic-card": dynamic(() => import("./holographic-card")),
  "exploded-layers": dynamic(() => import("./exploded-layers")),
  "folding-panel": dynamic(() => import("./folding-panel")),
  "cube-switcher": dynamic(() => import("./cube-switcher")),
  "credit-card": dynamic(() => import("./credit-card")),
  "device-mockup": dynamic(() => import("./device-mockup")),
  "product-spinner": dynamic(() => import("./product-spinner")),
  // Motion: 3D scenes
  "interactive-globe": dynamic(() => import("./interactive-globe")),
  "particle-sphere": dynamic(() => import("./particle-sphere")),
  "logo-3d": dynamic(() => import("./logo-3d")),
  "glass-shapes": dynamic(() => import("./glass-shapes")),
  "liquid-blob": dynamic(() => import("./liquid-blob")),
  "terrain-grid": dynamic(() => import("./terrain-grid")),
  "star-tunnel": dynamic(() => import("./star-tunnel")),
  "orbiting-icons": dynamic(() => import("./orbiting-icons")),
  "isometric-city": dynamic(() => import("./isometric-city")),
  "node-network": dynamic(() => import("./node-network")),
  // Motion: scroll effects
  "scroll-zoom-hero": dynamic(() => import("./scroll-zoom-hero")),
  "sticky-card-stack": dynamic(() => import("./sticky-card-stack")),
  "parallax-layers": dynamic(() => import("./parallax-layers")),
  "horizontal-gallery": dynamic(() => import("./horizontal-gallery")),
  "scroll-text-reveal": dynamic(() => import("./scroll-text-reveal")),
  "drawn-path": dynamic(() => import("./drawn-path")),
  "image-sequence": dynamic(() => import("./image-sequence")),
  "curtain-reveal": dynamic(() => import("./curtain-reveal")),
  "depth-timeline": dynamic(() => import("./depth-timeline")),
  "cylinder-carousel": dynamic(() => import("./cylinder-carousel")),
  // Motion: text and numbers
  // Motion: buttons and cursor
  "magnetic-button": dynamic(() => import("./magnetic-button")),
  "push-button": dynamic(() => import("./push-button")),
  "liquid-button": dynamic(() => import("./liquid-button")),
  "spotlight-border": dynamic(() => import("./spotlight-border")),
  dock: dynamic(() => import("./dock")),
  "image-trail": dynamic(() => import("./image-trail")),
  "confetti-burst": dynamic(() => import("./confetti-burst")),
  // Motion: backgrounds and transitions
  // Motion: heroes
  "media-expansion-hero": dynamic(() => import("./media-expansion-hero")),
  "scroll-morph-hero": dynamic(() => import("./scroll-morph-hero")),
  "gravity-headline": dynamic(() => import("./gravity-headline")),
  "text-window": dynamic(() => import("./text-window")),
  "xray-hero": dynamic(() => import("./xray-hero")),
  "magnifying-lens": dynamic(() => import("./magnifying-lens")),
  "keyboard-3d": dynamic(() => import("./keyboard-3d")),
  "shattered-glass": dynamic(() => import("./shattered-glass")),
  "day-to-night": dynamic(() => import("./day-to-night")),
  "portal-hero": dynamic(() => import("./portal-hero")),
};

/** One component's demo. Still rendered on the server. */
export function Demo({ name }: { name: string }) {
  return demos[name] ? createElement(demos[name]) : null;
}
