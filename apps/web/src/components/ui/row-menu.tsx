import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { Button } from "./button";

export function RowMenu({
  label,
  onEdit,
  onDelete,
  disabled,
}: {
  label: string;
  disabled?: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          size="icon"
          variant="ghost"
          disabled={disabled}
          aria-label={`Actions for ${label}`}
        >
          <Ellipsis />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className="z-30 min-w-32 rounded-md border bg-popover p-1 text-sm text-popover-foreground shadow-md"
        >
          <DropdownMenu.Item
            onSelect={onEdit}
            className="flex cursor-default items-center gap-2 rounded-sm px-2 py-2 outline-none focus:bg-accent"
          >
            <Pencil className="size-4" />
            Edit
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={onDelete}
            className="flex cursor-default items-center gap-2 rounded-sm px-2 py-2 text-destructive outline-none focus:bg-muted"
          >
            <Trash2 className="size-4" />
            Delete
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
