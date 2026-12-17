'use client';
import { Component } from 'react';

/* If WebGL is missing or fails, the page carries on without the 3D. */
export default class Guard extends Component {
  state = { bad: false };
  static getDerivedStateFromError() {
    return { bad: true };
  }
  render() {
    return this.state.bad ? null : this.props.children;
  }
}
