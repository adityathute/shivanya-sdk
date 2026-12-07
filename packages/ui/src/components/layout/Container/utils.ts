import type { ContainerProps } from "./Container.types";
import { CONTAINER_DEFAULTS, containerElements, containerPaddings, containerSizes } from "./config";

type ContainerResolvedProps = Omit<ContainerProps, "as" | "size" | "padding" | "centered"> & {
  as: NonNullable<ContainerProps["as"]>;
  size: string;
  padding: string;
  centered: boolean;
};

export function getContainerProps(props: ContainerProps = {}): ContainerResolvedProps {
  const mergedProps = { ...CONTAINER_DEFAULTS, ...props };
  return {
    ...mergedProps,
    as: containerElements[mergedProps.as] ?? CONTAINER_DEFAULTS.as,
    size: containerSizes[mergedProps.size] ?? containerSizes[CONTAINER_DEFAULTS.size],
    padding: containerPaddings[mergedProps.padding] ?? "",
  };
}
