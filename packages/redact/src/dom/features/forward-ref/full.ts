import { FiberTag, type Fiber } from '../../../core';
import { REACT_FORWARD_REF_TYPE } from '../../../react';
import { installRenderer, registerTypeMatcher, renderFunction } from '../../reconcile';
function renderForwardRef(fiber: Fiber): void {
    const props = fiber.v ?? {};
    if ('ref' in props) {
        const { ref, ...forwardedProps } = props;
        renderFunction(fiber, fiber.type.render, forwardedProps, fiber.ref ?? ref ?? null);
    } else {
        renderFunction(fiber, fiber.type.render, props, fiber.ref ?? null);
    }
}
registerTypeMatcher((_type, marker) => marker === REACT_FORWARD_REF_TYPE ? FiberTag.ForwardRef : null);
installRenderer(FiberTag.ForwardRef, renderForwardRef);
