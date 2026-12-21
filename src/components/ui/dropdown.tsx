import * as React from 'react'
import { CheckIcon, ChevronDownIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DropdownProps extends React.ComponentProps<'select'> {
  className?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
}

function Dropdown({\n  className,\n  onValueChange,\n  disabled,\n  ...props\n}: DropdownProps) {\n  const [isOpen, setIsOpen] = React.useState(false)\n  const [value, setValue] = React.useState<string>('')\n\n  return (\n    <div\n      className={cn(\n        'relative w-full',\n        className\n      )}\n    >\n      <button\n        onClick={() => setIsOpen(!isOpen)}\n        className={cn(\n          'w-full rounded-md border border-input bg-slate-900/90 backdrop-blur-md bg-background px-3 py-2 text-sm placeholder:text-muted-foreground shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
          {
            'data-[state=open]': isOpen,
            'data-[state=closed]': !isOpen,
          },
          className
        )}\n        aria-expanded={isOpen}\n        aria-label={t('common.select')}\n      >\n        <span className='line-clamp-1 w-full flex items-center justify-between gap-2 grow'>\n          <span>{value || t('common.select_none')}</span>\n          <ChevronDownIcon\n            className={cn(\n              'size-4 opacity-50',\n              'rotate-180: rotate-180',\n              'data-[state=open]:rotate-180'\n            }>\n          </ChevronDownIcon>\n        </span>\n      </button>\n\n      {isOpen && (\n        <div\n          className={cn(\n            'absolute right-0 z-50 mt-2 w-64 max-h-[var(--radix-dropdown-menu-height)] overflow-hidden rounded-md border border-white/10 bg-slate-950 p-1 shadow-md select-content-animate:duration-200 select-content-animate:data-[state=open]:slide-in-from-top-2 select-content-animate:data-[state=closed]:slide-out-to-top select-content-animate:data-[state=closed]:fade-out-0 select-content-animate:data-[state=closed]:zoom-out-95 select-content-animate:duration-180 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',\n            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',\n            'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95'\n          )}\n        >\n          <div className='p-1'>\n            {props.children}\n          </div>\n        </div>\n      )}\n    </div>\n  )\n}\n