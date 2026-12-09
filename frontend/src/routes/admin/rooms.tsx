import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LayoutGrid, Map as MapIcon, Pencil } from "lucide-react";
import { AdminFloorMap } from "@/components/admin/AdminFloorMap";
import { RoomEditForm } from "@/components/admin/RoomEditForm";
import { RoomFormModal } from "@/components/admin/RoomFormModal";
import { ConfirmDialog, fieldClass, selectClass } from "@/components/admin/ui";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { floorLabel, getBuilding } from "@/lib/campus";
import { BUILDINGS } from "@/lib/campus";
import { ROOM_TYPE_LABELS, ROOM_TYPE_VALUES } from "@/lib/roomTypes";
import { listManagedRooms, updateRoom } from "@/services/adminApi";
import type { ManagedRoom, RoomTypeValue } from "@/types/admin";
import type { BuildingCode } from "@/types/campus";

export const Route = createFileRoute("/admin/rooms")({
  component: AdminRooms,
});

type TypeFilter = "" | RoomTypeValue;
type StatusFilter = "" | "active" | "inactive";
type ViewMode = "map" | "table";

function AdminRooms() {
  const [rooms, setRooms] = useState<ManagedRoom[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState<string>("");
  const [floorKey, setFloorKey] = useState<string>("");
  const [type, setType] = useState<TypeFilter>("");
  const [status, setStatus] = useState<StatusFilter>("");
  const [reloadKey, setReloadKey] = useState<number>(0);
  const [editing, setEditing] = useState<ManagedRoom | null>(null);
  const [view, setView] = useState<ViewMode>("map");
  const [mapBuilding, setMapBuilding] = useState<BuildingCode>("C");
  const [mapFloor, setMapFloor] = useState<number>(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deactivating, setDeactivating] = useState<ManagedRoom | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    listManagedRooms()
      .then((result) => {
        if (cancelled) return;
        setRooms(result);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getApiErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!selectedId) return;
    tableRef.current
      ?.querySelector(`[data-room-id="${selectedId}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const setRoomActive = async (
    room: ManagedRoom,
    isActive: boolean,
  ): Promise<void> => {
    setIsBusy(true);
    try {
      await updateRoom(room.id, { isActive });
      toast.success(isActive ? "Sala włączona" : "Sala wyłączona");
      setDeactivating(null);
      reload();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setIsBusy(false);
    }
  };

  const selectRoom = (room: ManagedRoom): void => {
    setMapBuilding(room.buildingCode as BuildingCode);
    setMapFloor(room.floor);
    setSelectedId(room.id);
  };

  const handleToggle = (room: ManagedRoom, isActive: boolean): void => {
    if (isActive) {
      void setRoomActive(room, true);
      return;
    }
    setDeactivating(room);
  };

  const floorOptions = useMemo(() => {
    const keys = new Map<string, string>();
    for (const room of rooms ?? []) {
      keys.set(
        `${room.buildingCode}-${room.floor}`,
        `Budynek ${room.buildingCode}, ${floorLabel(room.floor)}`,
      );
    }
    return [...keys.entries()];
  }, [rooms]);

  const visibleRooms = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (rooms ?? []).filter((room) => {
      if (floorKey && `${room.buildingCode}-${room.floor}` !== floorKey)
        return false;
      if (type && room.roomType !== type) return false;
      if (status === "active" && !room.isActive) return false;
      if (status === "inactive" && room.isActive) return false;
      if (!needle) return true;
      return (
        room.signature.toLowerCase().includes(needle) ||
        room.name.toLowerCase().includes(needle)
      );
    });
  }, [rooms, search, floorKey, type, status]);

  const building = getBuilding(mapBuilding);
  const floorRooms = (rooms ?? []).filter(
    (room) => room.buildingCode === mapBuilding && room.floor === mapFloor,
  );
  const selectedRoom =
    floorRooms.find((room) => room.id === selectedId) ?? null;

  const selectBuilding = (code: BuildingCode): void => {
    const next = getBuilding(code);
    setMapBuilding(code);
    setMapFloor((prev) =>
      next.floors.some((f) => f.level === prev)
        ? prev
        : (next.floors[0]?.level ?? 0),
    );
    setSelectedId(null);
  };

  const selectFloor = (level: number): void => {
    setMapFloor(level);
    setSelectedId(null);
  };

  const switchClass = (isActive: boolean): string =>
    `flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
      isActive ? "bg-[#0F5C4E] text-white" : "text-gray-500 hover:bg-gray-50"
    }`;

  return (
    <div className="flex h-full min-h-0 flex-col gap-5">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-gray-900">Pokoje</h2>
        <div className="flex gap-1 rounded-full border border-gray-100 bg-white p-1.5 lg:hidden">
          <button
            type="button"
            aria-pressed={view === "map"}
            className={switchClass(view === "map")}
            onClick={() => setView("map")}
          >
            <MapIcon className="h-4 w-4" />
            Mapa
          </button>
          <button
            type="button"
            aria-pressed={view === "table"}
            className={switchClass(view === "table")}
            onClick={() => setView("table")}
          >
            <LayoutGrid className="h-4 w-4" />
            Tabela
          </button>
        </div>
      </div>

      {error && (
        <p className="shrink-0 rounded-2xl bg-red-50 p-3 text-sm font-bold text-red-600">
          {error}
        </p>
      )}

      <section
        className={cn(
          "shrink-0 flex-col gap-4 lg:flex",
          view === "map" ? "flex" : "hidden",
        )}
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1 rounded-full border border-gray-100 bg-white p-1.5">
            {BUILDINGS.map((b) => (
              <button
                key={b.code}
                type="button"
                aria-pressed={b.code === mapBuilding}
                className={switchClass(b.code === mapBuilding)}
                onClick={() => selectBuilding(b.code)}
              >
                Budynek {b.code}
              </button>
            ))}
          </div>
          <div className="flex gap-1 rounded-full border border-gray-100 bg-white p-1.5">
            {building.floors.map(({ level, label }) => (
              <button
                key={level}
                type="button"
                aria-pressed={level === mapFloor}
                className={switchClass(level === mapFloor)}
                onClick={() => selectFloor(level)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold text-gray-600">
            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-[#10B981]" />
              Aktywna
            </span>
            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full border-2 border-dashed border-gray-400" />
              Wyłączona
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row">
          <div className="flex min-h-65 flex-1 overflow-auto rounded-2xl bg-[radial-gradient(#f0f0f0_1px,transparent_1px)] bg-size-[24px_24px] p-2">
            {rooms === null ? (
              <p className="m-auto text-sm font-bold text-gray-500">
                Ładowanie sal…
              </p>
            ) : (
              <AdminFloorMap
                buildingCode={mapBuilding}
                floor={mapFloor}
                rooms={floorRooms}
                selectedRoomId={selectedRoom?.id ?? null}
                onSelectRoom={(room) => selectRoom(room as ManagedRoom)}
              />
            )}
          </div>
          <aside className="flex w-full shrink-0 flex-col gap-4 rounded-2xl border border-gray-100 bg-[#F7F8FA] p-5 lg:w-80 lg:self-start">
            {selectedRoom ? (
              <>
                <div>
                  <p className="text-2xl font-bold text-[#0F5C4E]">
                    {selectedRoom.signature}
                  </p>
                  <p className="text-sm text-gray-500">
                    Budynek {selectedRoom.buildingCode},{" "}
                    {floorLabel(selectedRoom.floor)}
                  </p>
                </div>
                <RoomEditForm
                  key={`${selectedRoom.id}-${selectedRoom.name}-${selectedRoom.roomType}-${selectedRoom.isActive}`}
                  room={selectedRoom}
                  onClose={() => setSelectedId(null)}
                  onSaved={reload}
                />
              </>
            ) : (
              <p className="m-auto text-center text-sm font-bold text-gray-500">
                Wybierz salę na mapie, aby ją edytować.
              </p>
            )}
          </aside>
        </div>
      </section>

      <section
        className={cn(
          "min-h-64 flex-1 flex-col gap-4 lg:flex",
          view === "table" ? "flex" : "hidden",
        )}
      >
        <div className="flex shrink-0 flex-wrap gap-3">
          <input
            className={`${fieldClass} sm:max-w-xs`}
            placeholder="Szukaj po sygnaturze lub nazwie…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className={`${selectClass} sm:max-w-[220px]`}
            value={floorKey}
            onChange={(e) => setFloorKey(e.target.value)}
          >
            <option value="">Wszystkie piętra</option>
            {floorOptions.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <select
            className={`${selectClass} sm:max-w-[200px]`}
            value={type}
            onChange={(e) => setType(e.target.value as TypeFilter)}
          >
            <option value="">Wszystkie typy</option>
            {ROOM_TYPE_VALUES.map((value) => (
              <option key={value} value={value}>
                {ROOM_TYPE_LABELS[value]}
              </option>
            ))}
          </select>
          <select
            className={`${selectClass} sm:max-w-[200px]`}
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
          >
            <option value="">Każdy status</option>
            <option value="active">Aktywne</option>
            <option value="inactive">Wyłączone</option>
          </select>
        </div>

        <div
          ref={tableRef}
          className="min-h-0 flex-1 overflow-auto rounded-2xl border border-gray-100"
        >
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="sticky top-0 z-10 bg-[#F7F8FA] text-xs tracking-wider text-gray-500 uppercase">
              <tr>
                <th className="px-4 py-3">Sygnatura</th>
                <th className="px-4 py-3">Nazwa</th>
                <th className="px-4 py-3">Typ</th>
                <th className="px-4 py-3">Lokalizacja</th>
                <th className="px-4 py-3">Status</th>
                <th className="sticky right-0 bg-[#F7F8FA] px-4 py-3 text-right lg:hidden">
                  Akcje
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visibleRooms.map((room) => (
                <tr
                  key={room.id}
                  data-room-id={room.id}
                  onClick={() => selectRoom(room)}
                  aria-selected={room.id === selectedId}
                  className={cn(
                    "cursor-pointer transition-colors hover:bg-[#F4F9F8]",
                    room.id === selectedId && "bg-[#E6F0EE] hover:bg-[#E6F0EE]",
                  )}
                >
                  <td className="px-4 py-3 font-bold text-gray-900">
                    {room.signature}
                  </td>
                  <td className="px-4 py-3 font-medium">{room.name}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {ROOM_TYPE_LABELS[room.roomType]}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    Budynek {room.buildingCode}, {floorLabel(room.floor)}
                  </td>
                  <td
                    className="px-4 py-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={room.isActive}
                        disabled={isBusy}
                        aria-label={`Sala ${room.signature} aktywna`}
                        onCheckedChange={(checked) =>
                          handleToggle(room, checked)
                        }
                        className="lg:hidden"
                      />
                      <span
                        className={cn(
                          "text-xs font-bold lg:rounded-full lg:px-3 lg:py-1",
                          room.isActive
                            ? "text-[#0F5C4E] lg:bg-[#E6F0EE]"
                            : "text-gray-500 lg:bg-gray-100",
                        )}
                      >
                        {room.isActive ? "Aktywna" : "Wyłączona"}
                      </span>
                    </div>
                  </td>
                  <td
                    className={cn(
                      "sticky right-0 px-4 py-3 lg:hidden",
                      room.id === selectedId ? "bg-[#E6F0EE]" : "bg-white",
                    )}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex justify-end">
                      <button
                        type="button"
                        aria-label={`Edytuj: ${room.signature}`}
                        title="Edytuj"
                        onClick={() => setEditing(room)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7F8FA] text-gray-600 hover:text-[#0F5C4E]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {rooms && visibleRooms.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center font-bold text-gray-500"
                  >
                    Brak pokoi.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {editing && (
        <RoomFormModal
          key={editing.id}
          room={editing}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}

      {deactivating && (
        <ConfirmDialog
          title="Wyłączyć salę?"
          message={
            deactivating.futureReservations > 0
              ? `Sala ${deactivating.signature} zniknie z mapy i nie będzie można jej rezerwować. Istniejące przyszłe rezerwacje (${deactivating.futureReservations}) zostaną zachowane.`
              : `Sala ${deactivating.signature} zniknie z mapy i nie będzie można jej rezerwować.`
          }
          confirmLabel="Wyłącz"
          isBusy={isBusy}
          onConfirm={() => void setRoomActive(deactivating, false)}
          onClose={() => setDeactivating(null)}
        />
      )}
    </div>
  );
}
