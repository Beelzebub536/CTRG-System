import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Home() {
  return (
    <div className="relative min-h-screen bg-white text-gray-800">
      <nav className="bg-[#183f78] text-white">
        <div className="mx-auto flex max-w-7xl justify-end gap-4 px-8 py-3">
          <Button asChild>
            <Link href="#announcements">Announcements Board</Link>
          </Button>
          <Button className="text-black" asChild variant="outline">
            <Link href="/sign-in">Sign In</Link>
          </Button>
        </div>
      </nav>

      {/* MAIN CONTENT */}
      <main className="py-12">
        <div className="mx-auto max-w-5xl space-y-12 px-6">
          <header className="space-y-3 text-center">
            <h1 className="text-4xl font-bold text-[#061742]">
              CTRG – Two-Stage Research Grant Program
            </h1>
            <p className="text-lg font-semibold text-[#183f78]">
              Scientific Research Committee (SRC) <br />
              School of Engineering & Physical Sciences (SEPS) <br />
              North South University <br />
              Dhaka, Bangladesh
            </p>
          </header>

          <section className="space-y-3">
            <h2 className="text-2xl font-semibold text-[#061742]">
              What is the CTRG Grant?
            </h2>
            <p>
              The Competitive Two-Stage Research Grant (CTRG) is an
              institutional research funding initiative of North South
              University designed to support high-impact, innovative, and
              policy-relevant research through a structured and transparent
              review process.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold text-[#061742]">
              Current Funding & Financial Overview
            </h2>

            <div className="overflow-x-auto rounded-md border border-[#183f78]">
              <table className="w-full">
                <tbody>
                  <tr className="border-b bg-[#f7f8fa]">
                    <td className="px-6 py-3 font-semibold">
                      Annual CTRG Budget
                    </td>
                    <td className="px-6 py-3 text-[#183f78]">
                      BDT 1–2 Crore (Approx.)
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="px-6 py-3 font-semibold">
                      Typical Grant Size
                    </td>
                    <td className="px-6 py-3 text-[#183f78]">BDT 2–10 Lakhs</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-semibold">
                      Proposals Funded per Cycle
                    </td>
                    <td className="px-6 py-3 text-[#183f78]">
                      Approximately 15–40
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold text-[#061742]">
              Two-Stage Review & Award Process
            </h2>
            <ol className="list-inside list-decimal space-y-2">
              <li>
                <strong className="text-[#183f78]">Submission:</strong>{" "}
                Proposals submitted during active cycle.
              </li>
              <li>
                <strong className="text-[#183f78]">Stage 1 Review:</strong>{" "}
                Independent peer evaluation.
              </li>
              <li>
                <strong className="text-[#183f78]">Revision:</strong> Selected
                proposals revised.
              </li>
              <li>
                <strong className="text-[#183f78]">Stage 2 Review:</strong>{" "}
                Verification of revisions.
              </li>
              <li>
                <strong className="text-[#183f78]">Final Approval:</strong>{" "}
                Funding decision by SRC Chair.
              </li>
            </ol>
          </section>
        </div>
      </main>
    </div>
  );
  // return (
  //   <main className="flex min-h-svh items-center justify-center px-4">
  //     <div className="mx-auto max-w-3xl text-center">
  //       <div className="mx-auto mt-6 flex max-w-sm flex-col gap-3 sm:flex-row sm:justify-center">
  //         <Button asChild>
  //           <Link href="/dashboard">Go to Dashboard</Link>
  //         </Button>
  //         <Button asChild variant="outline">
  //           <Link href="/sign-in">Sign In</Link>
  //         </Button>
  //       </div>
  //     </div>
  //   </main>
  // );
}
