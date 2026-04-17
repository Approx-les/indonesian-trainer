import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4" data-testid="not-found-page">
      <div className="text-6xl mb-4">🌴</div>
      <h2 className="text-lg font-bold mb-2">Страница не найдена</h2>
      <p className="text-sm text-muted-foreground text-center mb-6">
        Такой страницы нет. Вернитесь к урокам.
      </p>
      <Link href="/">
        <button
          className="px-6 py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold text-sm hover:opacity-90 transition-all"
          data-testid="button-go-home"
        >
          К урокам
        </button>
      </Link>
    </div>
  );
}
