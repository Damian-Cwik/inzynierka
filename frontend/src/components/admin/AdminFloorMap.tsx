import { ShapeElement } from "@/components/dashboard/FloorPlan";
import {
  REFERENCE_VIEWBOX_WIDTH,
  getFloorPlan,
  getShapeCenter,
} from "@/lib/floorGeometry";
import { cn } from "@/lib/utils";
import type { ManagedRoom } from "@/types/admin";

interface AdminFloorMapProps {
  buildingCode: string;
  floor: number;
  rooms: ManagedRoom[];
  selectedRoomId: string | null;
  onSelectRoom: (room: ManagedRoom) => void;
}

const BASE_WIDTH = 1100;

const ACTIVE_SHAPE =
  "fill-[#10B981]/25 stroke-[#10B981] hover:fill-[#10B981]/45";
const INACTIVE_SHAPE =
  "fill-gray-400/20 stroke-gray-400 [stroke-dasharray:14_10] hover:fill-gray-400/35";

export function AdminFloorMap({
  buildingCode,
  floor,
  rooms,
  selectedRoomId,
  onSelectRoom,
}: AdminFloorMapProps) {
  const plan = getFloorPlan(buildingCode, floor);

  if (!plan) {
    return (
      <p className="m-auto text-sm font-bold text-gray-500">
        Rzut w przygotowaniu
      </p>
    );
  }

  const unit = plan.viewBox.width / REFERENCE_VIEWBOX_WIDTH;

  return (
    <svg
      viewBox={`0 0 ${plan.viewBox.width} ${plan.viewBox.height}`}
      preserveAspectRatio="xMidYMid meet"
      role="group"
      aria-label="Rzut kondygnacji"
      className="m-auto h-auto max-h-[45vh] w-full shrink-0 rounded-xl bg-white select-none"
      style={{ maxWidth: `${BASE_WIDTH}px` }}
    >
      <image
        href={plan.imageUrl}
        width={plan.viewBox.width}
        height={plan.viewBox.height}
        aria-hidden="true"
      />
      {rooms.map((room) => {
        const shape = plan.shapes[room.svgId];
        if (!shape) return null;
        const isSelected = room.id === selectedRoomId;
        const center = getShapeCenter(shape);

        return (
          <g
            key={room.id}
            role="button"
            tabIndex={0}
            className="group outline-none"
            aria-label={`${room.signature}, ${room.name}, ${room.isActive ? "aktywna" : "wyłączona"}`}
            aria-pressed={isSelected}
            onClick={() => onSelectRoom(room)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelectRoom(room);
              }
            }}
          >
            <ShapeElement
              shape={shape}
              strokeWidth={(isSelected ? 8 : 4) * unit}
              className={cn(
                "cursor-pointer transition-colors duration-200 group-focus-visible:!stroke-[#2563EB]",
                room.isActive ? ACTIVE_SHAPE : INACTIVE_SHAPE,
                isSelected && "!stroke-[#2563EB]",
              )}
            />
            <text
              x={center.x}
              y={center.y}
              textAnchor="middle"
              dominantBaseline="middle"
              strokeWidth={8 * unit}
              style={{ fontSize: 34 * unit }}
              className="pointer-events-none fill-gray-900 stroke-white font-bold [paint-order:stroke]"
            >
              {room.signature}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
