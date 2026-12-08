// Native button/input primitives adapted from meme packages/ui; see NOTICE.
import type { ComponentProps } from 'react';
export function Button({className='',...props}:ComponentProps<'button'>){return <button data-slot="button" className={'button '+className} {...props}/>;}
export function Input({className='',...props}:ComponentProps<'input'>){return <input data-slot="input" className={'input '+className} {...props}/>;}
