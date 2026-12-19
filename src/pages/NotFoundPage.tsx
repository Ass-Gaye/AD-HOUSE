import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="bg-[#080808] py-28 text-center text-white">
      <div className="mx-auto max-w-lg px-5">
        <p className="font-mono text-xs tracking-[0.2em] uppercase text-[#D6A52D]">404</p>
        <h1 className="mt-3 font-editorial text-5xl font-medium text-white">Page Not Found</h1>
        <p className="mt-4 text-sm leading-relaxed text-[#C7C7C7]">
          The page you requested does not exist. Return to the AD HOUSE storefront to continue
          exploring.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex min-h-[48px] items-center justify-center bg-[#D6A52D] px-8 py-3.5 text-xs font-semibold tracking-[0.12em] uppercase text-[#080808] transition-colors hover:bg-[#E5B742]"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
