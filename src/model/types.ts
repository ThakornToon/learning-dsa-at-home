// Core data model for the DSA Visual Builder.
// See DESIGN.md section 4 for the full specification.

export type FieldType =
  | "number"
  | "string"
  | "boolean"
  | "color"
  | "enum"
  | "object"
  | "array";

export interface FieldDef {
  name: string;
  type: FieldType;
  default?: unknown;
  options?: string[]; // for `enum`
  fields?: FieldDef[]; // for `object`
  itemType?: Exclude<FieldType, "object" | "array">; // for `array`
}

export type PortSide = "top" | "right" | "bottom" | "left";

export interface PortDef {
  name: string;
  max: number | null; // null = unlimited outgoing connections
  side: PortSide;
}

export type NodeShape = "rounded" | "circle" | "square" | "diamond";

export interface NodeTypeDef {
  id: string;
  label: string;
  color: string;
  shape: NodeShape;
  fields: FieldDef[];
  ports: PortDef[];
}

/** Data payload carried by every React Flow node in the editor. */
export interface DsaNodeData {
  typeId: string;
  values: Record<string, unknown>;
  // React Flow v12 requires node data to be an index-signature record.
  [key: string]: unknown;
}

/** The persisted document format (what Save/Load reads and writes). */
export interface DsaDocument {
  version: number;
  meta?: { title?: string; author?: string; createdAt?: string };
  nodeTypes: Record<string, NodeTypeDef>;
  nodes: Array<{
    id: string;
    type: string; // node-type id
    position: { x: number; y: number };
    data: { values: Record<string, unknown> };
  }>;
  edges: Array<{
    id: string;
    source: string;
    sourceHandle?: string | null;
    target: string;
    targetHandle?: string | null;
    label?: string;
    directed?: boolean; // arrowhead on/off (default true)
  }>;
}
