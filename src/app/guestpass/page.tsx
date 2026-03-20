import Link from 'next/link';

export default function GuestPassPage() {
    return (
        <main className="min-h-screen bg-gray-50">
            <div className="mx-auto flex min-h-screen max-w-3xl items-center px-6 py-16">
                <div className="w-full rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
                    <h1 className="text-2xl font-bold text-gray-900">GuestPass is currently disabled</h1>
                    <p className="mt-3 text-sm text-gray-600">
                        The GuestPass module has been temporarily turned off in this system.
                    </p>
                    <div className="mt-6">
                        <Link
                            href="/"
                            className="inline-flex items-center rounded-md bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-700"
                        >
                            Return to dashboard
                        </Link>
                    </div>
                </div>
            </div>
        </main>
    );
}
