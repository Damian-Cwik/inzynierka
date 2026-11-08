import { useState } from "react";
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { Maximize, ZoomIn, ZoomOut } from "lucide-react";
import floorPlanUrl from "@/assets/budynek-c-pietro-1.png";
import { floorLabel } from "@/lib/campus";
import { FLOOR_PLAN_VIEWBOX, getShapeCenter } from "@/lib/floorGeometry";
import { cn } from "@/lib/utils";
import type { Room, RoomShape } from "@/types/campus";
import type { RoomStatus } from "@/types/dashboard";

interface FloorPlanProps {
  rooms: Room[];
  selectedRoomId: string | null;
  isLoading: boolean;
  error: string | null;
  getStatus: (room: Room) => RoomStatus;
  onSelectRoom: (room: Room) => void;
  onRetry: () => void;
}

interface TooltipState {
  room: Room;
  x: number;
  y: number;
}

const ZOOM_STEP = 0.25;
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2;
const BASE_WIDTH = 1100;
const TOOLTIP_WIDTH = 240;

const STATUS_LABEL: Record<RoomStatus, string> = {
  free: "Wolna",
  reserved: "Zarezerwowana",
  busy: "Zajęta",
};

const STATUS_DOT: Record<RoomStatus, string> = {
  free: "bg-[#10B981]",
  reserved: "bg-[#F59E0B]",
  busy: "bg-[#EF4444]",
};

const STATUS_SHAPE: Record<RoomStatus, string> = {
  free: "fill-[#10B981]/25 stroke-[#10B981] hover:fill-[#10B981]/45",
  reserved: "fill-[#F59E0B]/30 stroke-[#F59E0B] hover:fill-[#F59E0B]/50",
  busy: "fill-[#EF4444]/30 stroke-[#EF4444] hover:fill-[#EF4444]/50",
};

function ShapeElement({
  shape,
  className,
}: {
  shape: RoomShape;
  className: string;
}) {
  return shape.kind === "rect" ? (
    <rect
      x={shape.x}
      y={shape.y}
      width={shape.width}
      height={shape.height}
      rx="8"
      className={className}
    />
  ) : (
    <polygon points={shape.points} className={className} />
  );
}

export function FloorPlan({
  rooms,
  selectedRoomId,
  isLoading,
  error,
  getStatus,
  onSelectRoom,
  onRetry,
}: FloorPlanProps) {
  const [zoom, setZoom] = useState<number>(1);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const isPlaceholder = rooms.some((r) => r.isPlaceholder);

  const moveTooltip = (e: ReactPointerEvent<SVGGElement>, room: Room): void => {
    if (e.pointerType === "touch") return;
    setTooltip({ room, x: e.clientX, y: e.clientY });
  };

  const handleKeyDown = (e: KeyboardEvent<SVGGElement>, room: Room): void => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelectRoom(room);
    }
  };

  return (
    <div className="flex min-h-65 flex-1 flex-col gap-3 overflow-hidden p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-full border border-gray-50 bg-white px-5 py-3 shadow-[0_4px_20px_rgb(0,0,0,0.06)]">
          <span className="flex items-center gap-2 text-sm font-semibold text-gray-700">
            <span className="h-3 w-3 rounded-full bg-[#10B981] shadow-sm"></span>{" "}
            Wolna
          </span>
          <span className="flex items-center gap-2 text-sm font-semibold text-gray-700">
            <span className="h-3 w-3 rounded-full bg-[#F59E0B] shadow-sm"></span>{" "}
            Zarezerwowana
          </span>
          <span className="flex items-center gap-2 text-sm font-semibold text-gray-700">
            <span className="h-3 w-3 rounded-full bg-[#EF4444] shadow-sm"></span>{" "}
            Zajęta
          </span>
        </div>

        <div className="flex items-center gap-3">
          {isPlaceholder && (
            <span className="rounded-full bg-[#FFF0E6] px-3 py-1.5 text-xs font-bold text-[#FF8A00]">
              Podgląd poglądowy (rzut: Budynek C, Piętro 1)
            </span>
          )}
          <div className="flex rounded-full border border-gray-50 bg-white p-1.5 shadow-[0_4px_20px_rgb(0,0,0,0.06)]">
            <button
              type="button"
              aria-label="Przybliż"
              onClick={() => setZoom((z) => Math.min(ZOOM_MAX, z + ZOOM_STEP))}
              className="rounded-full p-2.5 text-gray-400 transition-colors hover:bg-gray-50 hover:text-gray-800"
            >
              <ZoomIn className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Oddal"
              onClick={() => setZoom((z) => Math.max(ZOOM_MIN, z - ZOOM_STEP))}
              className="rounded-full p-2.5 text-gray-400 transition-colors hover:bg-gray-50 hover:text-gray-800"
            >
              <ZoomOut className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Resetuj widok"
              onClick={() => setZoom(1)}
              className="rounded-full p-2.5 text-gray-400 transition-colors hover:bg-gray-50 hover:text-gray-800"
            >
              <Maximize className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-auto rounded-2xl bg-[radial-gradient(#f0f0f0_1px,transparent_1px)] bg-size-[24px_24px] p-2">
        {isLoading ? (
          <p className="m-auto text-sm font-bold text-gray-500">
            Ładowanie sal…
          </p>
        ) : error ? (
          <div className="m-auto flex flex-col items-center gap-3 rounded-2xl border border-[#EF4444]/20 bg-[#FFF0E6] p-4 text-center">
            <span className="text-sm font-bold text-[#EF4444]">{error}</span>
            <button
              type="button"
              onClick={onRetry}
              className="rounded-full bg-[#0F5C4E] px-5 py-2 text-sm font-bold text-white hover:bg-[#0B443A]"
            >
              Spróbuj ponownie
            </button>
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${FLOOR_PLAN_VIEWBOX.width} ${FLOOR_PLAN_VIEWBOX.height}`}
            preserveAspectRatio="xMidYMid meet"
            role="group"
            aria-label="Rzut kondygnacji"
            className="m-auto h-auto shrink-0 rounded-xl bg-white select-none"
            style={{
              width: `${zoom * 100}%`,
              maxWidth: `${BASE_WIDTH * zoom}px`,
            }}
          >
            <image
              href={floorPlanUrl}
              width={FLOOR_PLAN_VIEWBOX.width}
              height={FLOOR_PLAN_VIEWBOX.height}
              aria-hidden="true"
            />

            {rooms.map((room) => {
              const status = getStatus(room);
              const isSelected = room.id === selectedRoomId;
              const center = getShapeCenter(room.shape);

              return (
                <g
                  key={room.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${room.signature}, ${room.name}, ${STATUS_LABEL[status]}`}
                  aria-pressed={isSelected}
                  onClick={() => onSelectRoom(room)}
                  onKeyDown={(e) => handleKeyDown(e, room)}
                  onPointerEnter={(e) => moveTooltip(e, room)}
                  onPointerMove={(e) => moveTooltip(e, room)}
                  onPointerLeave={() => setTooltip(null)}
                >
                  <ShapeElement
                    shape={room.shape}
                    className={cn(
                      "cursor-pointer stroke-[4px] transition-colors duration-200",
                      STATUS_SHAPE[status],
                      isSelected && "stroke-[#0F5C4E] stroke-[10px]",
                    )}
                  />
                  <text
                    x={center.x}
                    y={center.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="pointer-events-none fill-gray-900 stroke-white stroke-[8px] text-[34px] font-bold [paint-order:stroke]"
                  >
                    {room.signature}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {tooltip && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 rounded-2xl border border-gray-50 bg-white p-4 shadow-[0_20px_60px_rgb(0,0,0,0.12)]"
          style={{
            width: TOOLTIP_WIDTH,
            left:
              tooltip.x + 16 + TOOLTIP_WIDTH > window.innerWidth
                ? tooltip.x - TOOLTIP_WIDTH - 16
                : tooltip.x + 16,
            top: Math.min(tooltip.y + 16, window.innerHeight - 190),
          }}
        >
          <p className="text-lg font-bold text-[#0F5C4E]">
            {tooltip.room.signature}
          </p>
          <p className="text-sm leading-tight font-bold text-gray-900">
            {tooltip.room.name}
          </p>
          <p className="mt-0.5 text-xs font-medium text-gray-500">
            {tooltip.room.roomType}
          </p>

          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
            <dt className="font-medium text-gray-400">Lokalizacja</dt>
            <dd className="font-bold text-gray-800">
              Budynek {tooltip.room.buildingCode},{" "}
              {floorLabel(tooltip.room.floor)}
            </dd>
          </dl>

          <div className="mt-3 flex items-center gap-2 rounded-full bg-[#F7F8FA] px-3 py-1.5 text-xs font-bold text-gray-700">
            <span
              className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[getStatus(tooltip.room)]}`}
            ></span>
            {STATUS_LABEL[getStatus(tooltip.room)]}
          </div>
        </div>
      )}
    </div>
  );
}
