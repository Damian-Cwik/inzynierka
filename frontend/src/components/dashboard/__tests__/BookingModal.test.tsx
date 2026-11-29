import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { BookingModal } from "@/components/dashboard/BookingModal";

interface RenderOptions {
  isOverlapping?: boolean;
  onSubmit?: (title: string) => Promise<void>;
  onClose?: () => void;
}

const renderModal = ({
  isOverlapping = false,
  onSubmit,
  onClose,
}: RenderOptions = {}) => {
  const submit =
    onSubmit ??
    vi.fn<(title: string) => Promise<void>>().mockResolvedValue(undefined);
  const close = onClose ?? vi.fn<() => void>();
  render(
    <BookingModal
      isOpen
      roomId="C101"
      date="2026-10-28"
      selectedStart={14 * 60}
      duration={45}
      isOverlapping={isOverlapping}
      onChangeStart={vi.fn<(d: number) => void>()}
      onChangeDuration={vi.fn<(d: number) => void>()}
      onClose={close}
      onSubmit={submit}
    />,
  );
  return { submit, close };
};

afterEach(cleanup);

describe("BookingModal", () => {
  it("nie renderuje się, gdy jest zamknięty", () => {
    render(
      <BookingModal
        isOpen={false}
        roomId="C101"
        date="2026-10-28"
        selectedStart={840}
        duration={45}
        isOverlapping={false}
        onChangeStart={vi.fn<(d: number) => void>()}
        onChangeDuration={vi.fn<(d: number) => void>()}
        onClose={vi.fn<() => void>()}
        onSubmit={vi
          .fn<(t: string) => Promise<void>>()
          .mockResolvedValue(undefined)}
      />,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("blokuje przycisk zatwierdzenia przy kolizji i nie wywołuje onSubmit", () => {
    const { submit } = renderModal({ isOverlapping: true });
    const button = screen.getByRole("button", {
      name: "Brak dostępności",
    }) as HTMLButtonElement;

    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(submit).not.toHaveBeenCalled();
    expect(
      screen.getByText("Wybrany czas pokrywa się z inną rezerwacją."),
    ).toBeTruthy();
  });

  it("zatwierdza rezerwację, pokazuje widok sukcesu i zamyka modal", async () => {
    const { submit, close } = renderModal();

    fireEvent.change(
      screen.getByPlaceholderText("np. Konsultacje ze studentami"),
      {
        target: { value: "  Konsultacje  " },
      },
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Zatwierdź Rezerwację" }),
    );

    expect(await screen.findByText("Zarezerwowano!")).toBeTruthy();
    expect(submit).toHaveBeenCalledTimes(1);
    expect(submit).toHaveBeenCalledWith("Konsultacje");

    await waitFor(() => expect(close).toHaveBeenCalledTimes(1), {
      timeout: 3000,
    });
  }, 10000);

  it("wyświetla błąd i pozostaje w formularzu, gdy API odrzuci zapis", async () => {
    const failing = vi
      .fn<(title: string) => Promise<void>>()
      .mockRejectedValue(new Error("Serwer niedostępny"));
    renderModal({ onSubmit: failing });

    fireEvent.change(
      screen.getByPlaceholderText("np. Konsultacje ze studentami"),
      { target: { value: "Konsultacje" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Zatwierdź Rezerwację" }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Serwer niedostępny");
    expect(screen.queryByText("Zarezerwowano!")).toBeNull();
  });

  it("nie wysyła rezerwacji bez tytułu i pokazuje błąd", () => {
    const { submit } = renderModal();

    fireEvent.change(
      screen.getByPlaceholderText("np. Konsultacje ze studentami"),
      { target: { value: "   " } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Zatwierdź Rezerwację" }),
    );

    expect(submit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe(
      "Podaj cel lub tytuł rezerwacji.",
    );
  });

  it("etykieta tytułu nie zawiera dopisku Opcjonalnie", () => {
    renderModal();
    expect(screen.queryByText(/opcjonalnie/i)).toBeNull();
  });

  it("rozwija panel edycji czasu po kliknięciu Edytuj", () => {
    renderModal();
    expect(screen.queryByText("Czas trwania")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Edytuj" }));
    expect(screen.getByText("Czas trwania")).toBeTruthy();
  });
});
