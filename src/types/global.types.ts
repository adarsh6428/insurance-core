// Information Sidebar
export interface IInformationSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  headerClasses?: string;
  bodyClasses?: string;
  headerIcon?: boolean | React.ReactNode
}