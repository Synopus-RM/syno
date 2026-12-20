"use client";
// If anything in the 3D scene fails (a model or HDRI that 404s, a CDN outage,
// a WebGL context loss), show the 2D poster instead. The rest of the page, its
// text, controls and the credit, keeps working.
import { Component, type ReactNode } from "react";

type Props = { fallback: ReactNode; children: ReactNode };

export class SceneBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("3D scene failed; showing the poster instead.", error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
