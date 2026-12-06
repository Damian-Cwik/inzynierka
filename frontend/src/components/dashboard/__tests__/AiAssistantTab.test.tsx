import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AiAssistantTab } from "@/components/dashboard/AiAssistantTab";
import type { ActionCard } from "@/types/dashboard";

const api = vi.hoisted(() => ({
  sendAiQuery: vi.fn(),
  updateBooking: vi.fn(),
  createBookingSeries: vi.fn(),
}));
vi.mock("@/services/bookingApi", () => api);

const baseCard: ActionCard = {
  kind: "create",
  roomId: "room-b",
  roomSignature: "C102",
  roomName: "Laboratorium",
  roomType: "Laboratorium",
  buildingCode: "C",
  floor: 1,
  date: "2030-01-10",
  start: "10:00",
  end: "12:00",
  reason: "Wolne",
};
const modifyCard: ActionCard = {
  ...baseCard,
  kind: "modify",
  reservationId: "res-1",
  previous: {
    roomSignature: "C101",
    roomName: "Aula",
    date: "2030-01-10",
    start: "08:00",
    end: "09:00",
  },
};
const seriesCard: ActionCard = {
  ...baseCard,
  kind: "create_series",
  title: "Zajęcia",
  slots: [
    { date: "2030-01-10", start: "10:00", end: "11:00" },
    { date: "2030-01-11", start: "08:00", end: "09:00" },
  ],
};

const setup = (props: { canReserve?: boolean } = {}) => {
  const onChanged = vi.fn<() => void>();
  const onApplyCreate = vi.fn<(card: ActionCard) => void>();
  render(
    <AiAssistantTab
      selectedRoom={null}
      date="2030-01-10"
      selectedStart={600}
      duration={60}
      onApplyCreate={onApplyCreate}
      onChanged={onChanged}
      {...props}
    />,
  );
  return { onChanged, onApplyCreate };
};

const ask = async (text = "pytanie") => {
  fireEvent.change(screen.getByPlaceholderText("Zapytaj asystenta..."), {
    target: { value: text },
  });
  fireEvent.click(screen.getByRole("button", { name: "Wyślij" }));
};

beforeEach(() => {
  api.sendAiQuery.mockReset();
  api.updateBooking.mockReset().mockResolvedValue(undefined);
  api.createBookingSeries.mockReset().mockResolvedValue(undefined);
});

afterEach(cleanup);

describe("AiAssistantTab", () => {
  it("wysyła zapytanie z kontekstem UI i pokazuje odpowiedź", async () => {
    // Arrange
    api.sendAiQuery.mockResolvedValue({ text: "Sala C102 jest wolna", actionCards: [] });
    setup();

    // Act
    await ask("Co jest wolne?");

    // Assert
    expect(await screen.findByText("Sala C102 jest wolna")).toBeTruthy();
    expect(api.sendAiQuery).toHaveBeenCalledWith({
      query: "Co jest wolne?",
      roomId: null,
      date: "2030-01-10",
      start: "10:00",
      end: "11:00",
      history: [],
    });
  });

  it("nie wysyła pustego zapytania", () => {
    // Arrange
    setup();

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Wyślij" }));

    // Assert
    expect(api.sendAiQuery).not.toHaveBeenCalled();
  });

  it("pokazuje komunikat błędu, gdy asystent jest niedostępny", async () => {
    // Arrange
    api.sendAiQuery.mockRejectedValue(new Error("Limit zapytań"));
    setup();

    // Act
    await ask();

    // Assert
    expect(await screen.findByText("Limit zapytań")).toBeTruthy();
  });

  it("karta nowej rezerwacji przekazuje propozycję do potwierdzenia", async () => {
    // Arrange
    api.sendAiQuery.mockResolvedValue({ text: "Proponuję", actionCards: [baseCard] });
    const { onApplyCreate } = setup();
    await ask();

    // Act
    fireEvent.click(await screen.findByRole("button", { name: "Przejdź do potwierdzenia" }));

    // Assert
    expect(onApplyCreate).toHaveBeenCalledWith(baseCard);
    expect(api.updateBooking).not.toHaveBeenCalled();
  });

  it("zatwierdzenie zmiany woła updateBooking raz i blokuje kartę", async () => {
    // Arrange
    api.sendAiQuery.mockResolvedValue({ text: "Zmiana", actionCards: [modifyCard] });
    const { onChanged } = setup();
    await ask();

    // Act
    fireEvent.click(await screen.findByRole("button", { name: "Zatwierdź zmianę" }));

    // Assert
    const applied = await screen.findByRole("button", { name: "Zmiana zatwierdzona" });
    expect((applied as HTMLButtonElement).disabled).toBe(true);
    expect(api.updateBooking).toHaveBeenCalledTimes(1);
    expect(api.updateBooking).toHaveBeenCalledWith("res-1", {
      roomId: "room-b",
      date: "2030-01-10",
      start: "10:00",
      end: "12:00",
    });
    expect(onChanged).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Zmieniono rezerwację: C102/)).toBeTruthy();
  });

  it("zatwierdzenie serii tworzy wszystkie terminy jednym wywołaniem", async () => {
    // Arrange
    api.sendAiQuery.mockResolvedValue({ text: "Seria", actionCards: [seriesCard] });
    const { onChanged } = setup();
    await ask();

    // Act
    fireEvent.click(await screen.findByRole("button", { name: "Zarezerwuj wszystkie (2)" }));

    // Assert
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(api.createBookingSeries).toHaveBeenCalledWith({
      roomId: "room-b",
      title: "Zajęcia",
      slots: seriesCard.slots,
    });
    expect(screen.getByText("Zarezerwowano 2 terminów w sali C102.")).toBeTruthy();
  });

  it("błąd zapisu pokazuje komunikat i pozwala spróbować ponownie", async () => {
    // Arrange
    api.sendAiQuery.mockResolvedValue({ text: "Zmiana", actionCards: [modifyCard] });
    api.updateBooking.mockRejectedValue(new Error("Termin zajęty"));
    const { onChanged } = setup();
    await ask();

    // Act
    fireEvent.click(await screen.findByRole("button", { name: "Zatwierdź zmianę" }));

    // Assert
    expect(await screen.findByText("Termin zajęty")).toBeTruthy();
    expect(onChanged).not.toHaveBeenCalled();
    const retry = screen.getByRole("button", { name: "Zatwierdź zmianę" }) as HTMLButtonElement;
    expect(retry.disabled).toBe(false);
  });

  it("student (canReserve=false) nie widzi kart rezerwacji", async () => {
    // Arrange
    api.sendAiQuery.mockResolvedValue({ text: "Odpowiedź", actionCards: [baseCard] });
    setup({ canReserve: false });

    // Act
    await ask();

    // Assert
    expect(await screen.findByText("Odpowiedź")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Przejdź do potwierdzenia" })).toBeNull();
  });

  it("wysyła do historii najwyżej 6 ostatnich wiadomości, bez powitania", async () => {
    // Arrange
    api.sendAiQuery.mockResolvedValue({ text: "ok", actionCards: [] });
    setup();

    // Act
    for (let i = 0; i < 5; i++) {
      await ask(`pytanie ${i}`);
      await waitFor(() => expect(api.sendAiQuery).toHaveBeenCalledTimes(i + 1));
      await waitFor(() =>
        expect((screen.getByRole("button", { name: "Wyślij" }) as HTMLButtonElement).disabled).toBe(false),
      );
    }

    // Assert
    const lastCall = api.sendAiQuery.mock.calls.at(-1)?.[0];
    expect(lastCall.history).toHaveLength(6);
    expect(lastCall.history[0]).toEqual({ sender: "user", text: "pytanie 1" });
  });
});
