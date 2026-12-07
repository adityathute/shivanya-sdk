import type { AspectRatioProps } from "./AspectRatio.types";
import { ASPECT_RATIO_DEFAULTS, aspectRatioElements, aspectRatios } from "./config";

type AspectRatioResolvedProps = Omit<AspectRatioProps, "as" | "ratio" | "ratioValue"> & {
  as: NonNullable<AspectRatioProps["as"]>;
  ratio: string | undefined;
  ratioValue: string | number;
};

export function getAspectRatioProps(props: AspectRatioProps = {}): AspectRatioResolvedProps {
  const mergedProps = { ...ASPECT_RATIO_DEFAULTS, ...props };
  return {
    ...mergedProps,
    as: aspectRatioElements[mergedProps.as] ?? ASPECT_RATIO_DEFAULTS.as,
    ratio: mergedProps.ratio ? aspectRatios[mergedProps.ratio] ?? undefined : undefined,
    ratioValue: mergedProps.ratioValue ?? mergedProps.ratio,
  };
}
