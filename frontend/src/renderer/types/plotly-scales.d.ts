// Plotly's named colour scales (Viridis, RdBu, ...): plain data, not part of
// plotly.js's typed API.
declare module 'plotly.js/src/components/colorscale/scales' {
  export const scales: Record<string, [number, string][]>;
}
