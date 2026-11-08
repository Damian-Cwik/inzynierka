import { Input } from "./ui/input";
import type { LucideIcon } from "lucide-react";

interface IconInputProps extends React.ComponentProps<"input"> {
  Icon: LucideIcon;
}

export function IconInput({ Icon, ...props }: IconInputProps) {
  return (
    <div className="relative w-full">
      <Icon className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-gray-400" />
      <Input className="pl-12" {...props} />
    </div>
  );
}
