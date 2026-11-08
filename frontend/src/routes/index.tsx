import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AiAssistantTab } from "@/components/dashboard/AiAssistantTab";
import { BookingModal } from "@/components/dashboard/BookingModal";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MyReservationsModal } from "@/components/dashboard/MyReservationsModal";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { FloorPlan } from "@/components/dashboard/FloorPlan";
import { RoomDetailsTab } from "@/components/dashboard/RoomDetailsTab";
import { TimelineScheduler } from "@/components/dashboard/TimelineScheduler";
import { useCampusSelection } from "@/hooks/useCampusSelection";
import { formatTime, useTimelineBooking } from "@/hooks/useTimelineBooking";
import { createBooking } from "@/services/bookingApi";
import { getTodayIsoDate } from "@/lib/date";
import { connectRealtime } from "@/lib/realtime";
import { getRooms } from "@/services/campusApi";
import type { BuildingCode } from "@/types/campus";
import type { Room, SidebarTab } from "@/types/dashboard";

export const Route = createFileRoute("/")({
  component: DashboardIndex,
});

function DashboardIndex() {
  const {
    building,
    floor: activeFloor,
    selectBuilding,
    selectFloor,
  } = useCampusSelection();
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIsoDate);
  const [selectedEndDate, setSelectedEndDate] =
    useState<string>(getTodayIsoDate);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);
  const silentReloadRef = useRef<boolean>(false);
  const [isMyOpen, setIsMyOpen] = useState<boolean>(false);

  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("details");
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isTimelineExpanded, setIsTimelineExpanded] = useState<boolean>(false);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const selectedRoom: Room | null =
    rooms.find((r) => r.id === selectedRoomId) ?? rooms[0] ?? null;

  const timeline = useTimelineBooking(
    selectedRoom,
    selectedDate,
    undefined,
    undefined,
    selectedEndDate,
  );

  const handleChangeDateRange = (startDate: string, endDate: string): void => {
    setSelectedDate(startDate);
    setSelectedEndDate(endDate);
  };

  // Odświeżenie w tle (zdarzenia WS, własna rezerwacja): bez ekranu ładowania.
  const silentReload = useRef((): void => {
    silentReloadRef.current = true;
    setReloadKey((k) => k + 1);
  }).current;

  useEffect(() => connectRealtime(silentReload), [silentReload]);

  useEffect(() => {
    let cancelled = false;
    const silent = silentReloadRef.current;
    silentReloadRef.current = false;
    if (!silent) {
      setIsLoading(true);
      setError(null);
    }

    getRooms(building.code, activeFloor)
      .then((data) => {
        if (!cancelled) setRooms(data);
      })
      .catch((err: unknown) => {
        if (!cancelled && !silent) {
          setError(
            err instanceof Error
              ? err.message
              : "Nie udało się pobrać listy sal.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [building.code, activeFloor, reloadKey]);

  const handleFloorChange = (floor: number): void => {
    selectFloor(floor);
    setSelectedRoomId(null);
  };

  const handleBuildingChange = (code: BuildingCode): void => {
    selectBuilding(code);
    setSelectedRoomId(null);
  };

  const handleSelectRoom = (room: Room): void => {
    setSelectedRoomId(room.id);
    setSidebarTab("details");
  };

  const openModal = (): void => {
    setIsSidebarOpen(false);
    setIsModalOpen(true);
  };

  const handleSubmitBooking = async (title: string): Promise<void> => {
    if (!selectedRoom) throw new Error("Nie wybrano sali.");

    await createBooking({
      roomId: selectedRoom.id,
      date: selectedDate,
      endDate: selectedEndDate,
      start: formatTime(timeline.selectedStart),
      end: formatTime(timeline.selectedStart + timeline.duration),
      title,
    });

    // Stan sali zmienia się wyłącznie na podstawie danych pobranych z bazy
    // po potwierdzeniu zapisu - bez lokalnej (optymistycznej) aktualizacji.
    silentReload();
  };

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#F7F8FA] font-sans text-gray-800 selection:bg-[#0F5C4E] selection:text-white lg:h-dvh">
      <BookingModal
        isOpen={isModalOpen}
        roomId={selectedRoom?.signature ?? null}
        date={selectedDate}
        endDate={selectedEndDate}
        selectedStart={timeline.selectedStart}
        duration={timeline.duration}
        isOverlapping={timeline.isOverlapping}
        onChangeStart={timeline.changeStart}
        onChangeDuration={timeline.changeDuration}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmitBooking}
      />

      <MyReservationsModal
        isOpen={isMyOpen}
        onClose={() => setIsMyOpen(false)}
        onChanged={silentReload}
      />

      <DashboardHeader
        onOpenMyReservations={() => setIsMyOpen(true)}
        building={building}
        onBuildingChange={handleBuildingChange}
        activeFloor={activeFloor}
        onFloorChange={handleFloorChange}
      />

      <div className="flex flex-1 flex-col gap-4 px-4 pb-4 lg:min-h-0 lg:flex-row lg:overflow-hidden">
        <main className="flex flex-col overflow-hidden rounded-[2rem] bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] lg:min-w-0 lg:flex-1">
          <FloorPlan
            rooms={rooms}
            selectedRoomId={selectedRoom?.id ?? null}
            isLoading={isLoading}
            error={error}
            getStatus={timeline.getStatusFor}
            onSelectRoom={handleSelectRoom}
            onRetry={() => setReloadKey((k) => k + 1)}
          />

          <TimelineScheduler
            rooms={rooms}
            selectedRoom={selectedRoom}
            activeFloor={activeFloor}
            selectedDate={selectedDate}
            endDate={selectedEndDate}
            onChangeDateRange={handleChangeDateRange}
            isExpanded={isTimelineExpanded}
            selectedStart={timeline.selectedStart}
            duration={timeline.duration}
            isOverlapping={timeline.isOverlapping}
            dragMode={timeline.dragMode}
            timelineRef={timeline.timelineRef}
            onToggleExpanded={() => setIsTimelineExpanded((v) => !v)}
            onSelectRoom={handleSelectRoom}
            onChangeStart={timeline.changeStart}
            onChangeDuration={timeline.changeDuration}
            onStartMove={timeline.startMove}
            onStartResize={timeline.startResize}
          />
        </main>

        <DashboardSidebar
          isOpen={isSidebarOpen}
          tab={sidebarTab}
          onTabChange={setSidebarTab}
          onOpen={() => setIsSidebarOpen(true)}
          onClose={() => setIsSidebarOpen(false)}
          detailsPanel={
            <RoomDetailsTab
              room={selectedRoom}
              date={selectedDate}
              endDate={selectedEndDate}
              activeFloor={activeFloor}
              selectedStart={timeline.selectedStart}
              duration={timeline.duration}
              roomStatus={timeline.roomStatus}
              isOverlapping={timeline.isOverlapping}
              isPast={timeline.isPast}
              onReserve={openModal}
            />
          }
          assistantPanel={
            <AiAssistantTab
              selectedRoom={selectedRoom}
              date={selectedDate}
              selectedStart={timeline.selectedStart}
              duration={timeline.duration}
              onConfirm={openModal}
            />
          }
        />
      </div>
    </div>
  );
}
