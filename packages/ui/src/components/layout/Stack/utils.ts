import type { StackProps } from "./Stack.types";
import { STACK_DEFAULTS, stackAlignments, stackDirections, stackElements, stackGaps, stackJustify } from "./config";
type StackResolvedProps = Omit<StackProps, "as" | "direction" | "align" | "justify" | "gap" | "wrap"> & {
  as: string;
  direction: string;
  align: string;
  justify: string;
  gap: string;
  wrap: "" | "shivanya-stack-wrap";
};

export function getStackProps(props: StackProps = {}): StackResolvedProps { const mergedProps = { ...STACK_DEFAULTS, ...props }; return { ...mergedProps, as: stackElements[mergedProps.as] ?? STACK_DEFAULTS.as, direction: stackDirections[mergedProps.direction], align: stackAlignments[mergedProps.align], justify: stackJustify[mergedProps.justify], gap: stackGaps[mergedProps.gap], wrap: mergedProps.wrap ? "shivanya-stack-wrap" : "" }; }
