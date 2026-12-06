import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MyReservationsModal } from "@/components/dashboard/MyReservationsModal";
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
  getMyReservations: vi.fn(),
  cancelReservation: vi.fn(),
  updateBooking: vi.fn(),
  getAllRooms: vi.fn(),
}));

vi.mock("@/services/bookingApi", () => api);
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const renderModal = () => {
  const onChanged = vi.fn<() => void>();
  render(
    <MyReservationsModal
      isOpen
      onClose={vi.fn<() => void>()}
      onChanged={onChanged}
    />,
  );
  return { onChanged };
};

beforeEach(() => {
  api.getMyReservations.mockReset().mockResolvedValue([reservation]);
  api.cancelReservation.mockReset().mockResolvedValue(undefined);
  api.updateBooking.mockReset().mockResolvedValue(undefined);
  api.getAllRooms.mockReset().mockResolvedValue([
    { id: "room-a", signature: "C101", name: "Sala wykładowa" },
    { id: "room-b", signature: "C102", name: "Laboratorium" },
  ]);
});

afterEach(cleanup);

describe("MyReservationsModal - usuwanie", () => {
  it("klik kosza pokazuje potwierdzenie i nie anuluje od razu", async () => {
    // Arrange
    renderModal();
    const trashButton = await screen.findByRole("button", {
      name: "Anuluj rezerwację: Konsultacje",
    });

    // Act
    fireEvent.click(trashButton);

    // Assert
    expect(screen.getByText("Anulować rezerwację?")).toBeTruthy();
    expect(api.cancelReservation).not.toHaveBeenCalled();
  });

  it('"Anuluj" zamyka dialog bez usuwania', async () => {
    // Arrange
    renderModal();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Anuluj rezerwację: Konsultacje",
      }),
    );

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Anuluj" }));

    // Assert
    expect(screen.queryByText("Anulować rezerwację?")).toBeNull();
    expect(api.cancelReservation).not.toHaveBeenCalled();
  });

  it("potwierdzenie usuwa rezerwację i odświeża listę", async () => {
    // Arrange
    const { onChanged } = renderModal();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Anuluj rezerwację: Konsultacje",
      }),
    );

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Anuluj rezerwację" }));

    // Assert
    await waitFor(() =>
      expect(api.cancelReservation).toHaveBeenCalledWith("r1"),
    );
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(api.getMyReservations).toHaveBeenCalledTimes(2);
    expect(screen.queryByText("Anulować rezerwację?")).toBeNull();
  });
});

describe("MyReservationsModal - edycja", () => {
  it("klik ołówka otwiera modal, a zapis woła updateBooking", async () => {
    // Arrange
    const { onChanged } = renderModal();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Edytuj rezerwację: Konsultacje",
      }),
    );
    await waitFor(() => expect(api.getAllRooms).toHaveBeenCalled());
    const select = screen.getByRole("combobox") as HTMLSelectElement;
    await waitFor(() => expect(select.options).toHaveLength(2));

    // Act
    fireEvent.change(select, { target: { value: "room-b" } });
    fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));

    // Assert
    expect(
      screen.getByRole("dialog", { name: "Edytuj rezerwację" }),
    ).toBeTruthy();
    await waitFor(() =>
      expect(api.updateBooking).toHaveBeenCalledWith("r1", {
        roomId: "room-b",
        date: "2030-01-10",
        start: "09:00",
        end: "10:00",
        title: "Konsultacje",
      }),
    );
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
  });

  it("błąd kolizji pokazuje toast i zostawia modal otwarty", async () => {
    // Arrange
    const { toast } = await import("sonner");
    api.updateBooking.mockRejectedValue(
      new Error("Ten termin jest już zajęty"),
    );
    renderModal();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Edytuj rezerwację: Konsultacje",
      }),
    );

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));

    // Assert
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(
      screen.getByRole("dialog", { name: "Edytuj rezerwację" }),
    ).toBeTruthy();
  });
});
