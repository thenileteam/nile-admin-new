/**
 * Nile design system primitives.
 *
 * Shared building blocks for every console screen. Colour comes from the `ui.*`
 * tokens; no raw values live in a component. The older `@/components/ui` module
 * stays until each screen moves over.
 */
export { Button, ButtonRow, IconButton, LinkButton } from "./Button";
export type { ButtonProps, ButtonSize, ButtonVariant, IconButtonProps, LinkButtonProps } from "./Button";

export { Banner } from "./Banner";
export type { BannerProps } from "./Banner";

export { Checkbox } from "./Checkbox";
export type { CheckboxProps } from "./Checkbox";

export { ConfirmDialog } from "./ConfirmDialog";
export type { ConfirmDialogProps } from "./ConfirmDialog";

export { Dialog } from "./Dialog";
export type { DialogProps } from "./Dialog";

export { EmptyState } from "./EmptyState";
export type { EmptyStateProps } from "./EmptyState";

export { ErrorState } from "./ErrorState";
export type { ErrorStateProps } from "./ErrorState";

export { Field, useFieldIds } from "./Field";
export type { FieldProps } from "./Field";

export { Input, PasswordInput, Select, Textarea } from "./Input";

export { PageHeader } from "./PageHeader";
export type { Crumb, PageHeaderProps } from "./PageHeader";

export { Pagination } from "./Pagination";
export type { PaginationProps } from "./Pagination";

export { SearchInput } from "./SearchInput";
export type { SearchInputProps } from "./SearchInput";

export { Segmented } from "./Segmented";
export type { SegmentedOption, SegmentedProps } from "./Segmented";

export { Sidebar } from "./Sidebar";
export type { SidebarGroup, SidebarItem, SidebarProps } from "./Sidebar";

export { Skeleton, SkeletonText, TableSkeleton } from "./Skeleton";

export { Tabs } from "./Tabs";
export type { TabItem, TabsProps } from "./Tabs";

export { StatusChip } from "./StatusChip";
export type { StatusChipProps } from "./StatusChip";

export { Card, Panel } from "./Surface";
export type { PanelProps } from "./Surface";

export { Switch } from "./Switch";
export type { SwitchProps } from "./Switch";

export { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "./Table";
export type { SortDirection, TableCellProps, TableHeaderCellProps } from "./Table";

export { Toaster, toast } from "./Toast";
