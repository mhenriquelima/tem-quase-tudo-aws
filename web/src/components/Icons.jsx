function icone(caminhos) {
  return function Icone({ className = 'h-5 w-5', ...props }) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
        {...props}
      >
        {caminhos}
      </svg>
    );
  };
}

export const BagIcon = icone(<><path d="M6 7h12l1 13H5L6 7z" /><path d="M9 7a3 3 0 0 1 6 0" /></>);
export const CartIcon = icone(<><path d="M3 4h2l2.4 10.2a2 2 0 0 0 2 1.6h7.2a2 2 0 0 0 2-1.5L20 8H6" /><circle cx="9" cy="20" r="1" /><circle cx="17" cy="20" r="1" /></>);
export const SearchIcon = icone(<><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.35-4.35" /></>);
export const MenuIcon = icone(<path d="M4 6h16M4 12h16M4 18h16" />);
export const CloseIcon = icone(<path d="M6 6l12 12M18 6L6 18" />);
export const TrashIcon = icone(<><path d="M4 7h16" /><path d="M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13" /><path d="M9 7V4h6v3" /></>);
export const PlusIcon = icone(<path d="M12 5v14M5 12h14" />);
export const MinusIcon = icone(<path d="M5 12h14" />);
export const CheckIcon = icone(<path d="M5 13l4 4L19 7" />);
export const ArrowLeftIcon = icone(<path d="M15 18l-6-6 6-6" />);
export const BoxIcon = icone(<><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" /><path d="M3 8l9 5 9-5M12 13v8" /></>);
export const ReceiptIcon = icone(<><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z" /><path d="M9 8h6M9 12h6" /></>);
export const AlertIcon = icone(<><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></>);
