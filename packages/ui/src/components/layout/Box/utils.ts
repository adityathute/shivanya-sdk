import type { BoxProps } from "./Box.types";
import { BOX_DEFAULTS, boxElements, boxMargins, boxPaddings, boxRounded, boxShadows } from "./config";

type BoxResolvedProps = Omit<BoxProps, "as" | "padding" | "margin" | "rounded" | "shadow"> & {
  as: NonNullable<BoxProps["as"]>;
  padding: string;
  margin: string;
  rounded: string;
  shadow: string;
};

export function getBoxProps(props: BoxProps = {}): BoxResolvedProps {
  const mergedProps = { ...BOX_DEFAULTS, ...props };
  return {
    ...mergedProps,
    as: boxElements[mergedProps.as] ?? BOX_DEFAULTS.as,
    padding: boxPaddings[mergedProps.padding] ?? "",
    margin: boxMargins[mergedProps.margin] ?? "",
    rounded: boxRounded[mergedProps.rounded] ?? "",
    shadow: boxShadows[mergedProps.shadow] ?? "",
  };
}
