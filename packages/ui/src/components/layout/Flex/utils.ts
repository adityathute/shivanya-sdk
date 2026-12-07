import type { FlexProps } from "./Flex.types";
import { FLEX_DEFAULTS, flexAlign, flexDirections, flexElements, flexGaps, flexJustify, flexWrap } from "./config";
type FlexResolvedProps = Omit<FlexProps, "as" | "direction" | "justify" | "align" | "wrap" | "gap"> & {
  as: string;
  direction: string;
  justify: string;
  align: string;
  wrap: string;
  gap: string;
};

export function getFlexProps(props: FlexProps = {}): FlexResolvedProps {
  const mergedProps = { ...FLEX_DEFAULTS, ...props };
  return { ...mergedProps, as: flexElements[mergedProps.as] ?? FLEX_DEFAULTS.as, direction: flexDirections[mergedProps.direction], justify: flexJustify[mergedProps.justify], align: flexAlign[mergedProps.align], wrap: flexWrap[mergedProps.wrap], gap: flexGaps[mergedProps.gap] };
}
