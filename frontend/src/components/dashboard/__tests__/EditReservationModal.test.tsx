import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EditReservationModal } from "@/components/dashboard/EditReservationModal";
import type { MyReservation } from "@/types/dashboard";

const reservation: MyReservation = {
  id: "r1",
  roomId: "room-a",
  roomSignature: "C101",
  roomName: "Sala wykładowa",
  date: "2030-01-10",
  start: "09:00",
  end: "10:00",
  title: "Konsultacje",
};

const api = vi.hoisted(() => ({
  getAllRooms: vi.fn(),
  updateBooking: vi.fn(),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@/services/bookingApi", () => api);
vi.mock("sonner", () => ({ toast }));

const setup = () => {
  const onClose = vi.fn<() => void>();
  const onSaved = vi.fn<() => void>();
  render(
    <EditReservationModal reservation={reservation} onClose={onClose} onSaved={onSaved} />,
  );
  return { onClose, onSaved };
};

const titleInput = () => screen.getByDisplayValue("Konsultacje");

beforeEach(() => {
  api.getAllRooms.mockReset().mockResolvedValue([
    { id: "room-a", signature: "C101", name: "Sala wykładowa" },
  ]);
  api.updateBooking.mockReset().mockResolvedValue(undefined);
  toast.success.mockReset();
  toast.error.mockReset();
});

afterEach(cleanup);

describe("EditReservationModal", () => {
  it("wypełnia formularz danymi rezerwacji", () => {
    // Act
    setup();

    // Assert
    expect(titleInput()).toBeTruthy();
    expect(screen.getByDisplayValue("2030-01-10")).toBeTruthy();
    expect(screen.getByDisplayValue("09:00")).toBeTruthy();
    expect(screen.getByDisplayValue("10:00")).toBeTruthy();
  });

  it("pusty tytuł (same spacje) nie wysyła żądania i pokazuje komunikat", async () => {
    // Arrange
    const { onSaved } = setup();
    fireEvent.change(titleInput(), { target: { value: "   " } });

    // Act
    fireEvent.submit(screen.getByRole("button", { name: "Zapisz" }).closest("form")!);

    // Assert
    expect(toast.error).toHaveBeenCalledWith("Podaj cel lub tytuł rezerwacji.");
    expect(api.updateBooking).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("zapisuje z przyciętym tytułem, pokazuje sukces i zamyka okno", async () => {
    // Arrange
    const { onClose, onSaved } = setup();
    fireEvent.change(titleInput(), { target: { value: "  Nowy tytuł  " } });

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));

    // Assert
    await waitFor(() =>
      expect(api.updateBooking).toHaveBeenCalledWith("r1", {
        roomId: "room-a",
        date: "2030-01-10",
        start: "09:00",
        end: "10:00",
        title: "Nowy tytuł",
      }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(toast.success).toHaveBeenCalledWith("Zapisano rezerwację");
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it("przycisk Anuluj zamyka okno bez zapisu", () => {
    // Arrange
    const { onClose } = setup();

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Anuluj" }));

    // Assert
    expect(onClose).toHaveBeenCalled();
    expect(api.updateBooking).not.toHaveBeenCalled();
  });

  it("błąd serwera pokazuje toast i nie zamyka okna", async () => {
    // Arrange
    api.updateBooking.mockRejectedValue(new Error("Ten termin jest już zajęty"));
    const { onClose, onSaved } = setup();

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));

    // Assert
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(onClose).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });
});
