import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AiActionCard } from "@/components/dashboard/AiActionCard";
import type { ActionCard } from "@/types/dashboard";

const createCard: ActionCard = {
  kind: "create",
  roomId: "room-c-1-slot-2",
  roomSignature: "C106",
  roomName: "Laboratorium komputerowe",
  roomType: "Laboratorium",
  buildingCode: "C",
  floor: 1,
  date: "2026-10-28",
  start: "14:00",
  end: "16:00",
  reason: "Laboratorium wolne w tym terminie",
};

const modifyCard: ActionCard = {
  ...createCard,
  kind: "modify",
  reservationId: "res-1",
  start: "16:00",
  end: "17:00",
  previous: {
    roomSignature: "C101",
    roomName: "Aula wykładowa",
    date: "2026-10-28",
    start: "14:00",
    end: "15:00",
  },
};

const seriesCard: ActionCard = {
  ...createCard,
  kind: "create_series",
  title: "Zajęcia",
  slots: [
    { date: "2026-11-10", start: "10:00", end: "11:00" },
    { date: "2026-11-11", start: "08:00", end: "12:00" },
  ],
};

afterEach(cleanup);

describe("AiActionCard", () => {
  it("dla nowej rezerwacji pokazuje salę, typ, termin i przechodzi do potwierdzenia", () => {
    const onCreate = vi.fn<(card: ActionCard) => void>();
    const onModify = vi.fn<(card: ActionCard) => void>();
    render(
      <AiActionCard
        card={createCard}
        onCreate={onCreate}
        onModify={onModify}
      />,
    );

    expect(screen.getByText(/C106/)).toBeTruthy();
    expect(screen.getByText(/Laboratorium, budynek C/)).toBeTruthy();
    expect(screen.getByText(/2026-10-28, 14:00-16:00/)).toBeTruthy();
    expect(screen.getByText(/Laboratorium wolne/)).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Przejdź do potwierdzenia" }),
    );
    expect(onCreate).toHaveBeenCalledWith(createCard);
    expect(onModify).not.toHaveBeenCalled();
  });

  it("dla zmiany pokazuje stary i nowy termin oraz zatwierdza zmianę", () => {
    const onCreate = vi.fn<(card: ActionCard) => void>();
    const onModify = vi.fn<(card: ActionCard) => void>();
    render(
      <AiActionCard
        card={modifyCard}
        onCreate={onCreate}
        onModify={onModify}
      />,
    );

    expect(screen.getByText(/C101, 2026-10-28, 14:00-15:00/)).toBeTruthy();
    expect(screen.getByText(/2026-10-28, 16:00-17:00/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Zatwierdź zmianę" }));
    expect(onModify).toHaveBeenCalledWith(modifyCard);
    expect(onCreate).not.toHaveBeenCalled();
  });

  it("blokuje przycisk w trakcie zapisu i po zatwierdzeniu", () => {
    const noop = vi.fn<(card: ActionCard) => void>();
    const { rerender } = render(
      <AiActionCard card={modifyCard} isBusy onCreate={noop} onModify={noop} />,
    );
    expect((screen.getByRole("button") as HTMLButtonElement).disabled).toBe(
      true,
    );

    rerender(
      <AiActionCard
        card={modifyCard}
        isApplied
        onCreate={noop}
        onModify={noop}
      />,
    );
    const button = screen.getByRole("button", {
      name: "Zmiana zatwierdzona",
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it("dla serii wypisuje wszystkie terminy i rezerwuje je jednym kliknięciem", () => {
    const onCreate = vi.fn<(card: ActionCard) => void>();
    const onModify = vi.fn<(card: ActionCard) => void>();
    render(
      <AiActionCard
        card={seriesCard}
        onCreate={onCreate}
        onModify={onModify}
      />,
    );

    expect(screen.getByText("2026-11-10, 10:00-11:00")).toBeTruthy();
    expect(screen.getByText("2026-11-11, 08:00-12:00")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Zarezerwuj wszystkie (2)" }),
    );
    expect(onModify).toHaveBeenCalledWith(seriesCard);
    expect(onCreate).not.toHaveBeenCalled();
  });
});
