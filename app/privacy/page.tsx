import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | OAK IT Solutions",
  description:
    "How OAK IT Solutions and Supplies Ltd collects, uses, shares, protects and retains personal data across our websites, products and services.",
  openGraph: {
    title: "Privacy Policy | OAK IT Solutions",
    description:
      "How OAK IT Solutions and Supplies Ltd collects, uses, shares, protects and retains personal data across our websites, products and services.",
    url: "https://oakitsolutionsandsupplies.com/privacy",
    siteName: "OAK IT Solutions",
    type: "website",
  },
};

const PrivacyPolicy = () => {
  return (
    <main className="py-10 px-4 lg:px-20 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100">
      <article className="max-w-4xl mx-auto">
        <header className="mb-10">
          <h1 className="text-4xl font-bold text-center mb-4">Privacy Policy</h1>
          <p className="text-center text-sm text-gray-600 dark:text-gray-400">
            Effective date: 26 December 2026 &middot; Last updated: 26 December 2026
          </p>
        </header>

        <div className="space-y-8 leading-relaxed">
          <section aria-labelledby="who-we-are">
            <h2 id="who-we-are" className="text-2xl font-semibold mb-3">
              1. Who we are
            </h2>
            <p className="mb-3">
              OAK IT Solutions and Supplies Ltd is a technology company based at Central Road,
              next to Total Bahai, Kampala, Uganda. We provide IT services, software and cloud
              products including ClassicPOS, Invoisa, ClaimsPro and QuizAI, and we publish the
              OAK IS&amp;S Journal blog. For privacy questions contact{" "}
              <a
                href="mailto:info@oakitsolutionsandsupplies.com"
                className="text-blue-600 dark:text-blue-400 hover:underline"
              >
                info@oakitsolutionsandsupplies.com
              </a>{" "}
              or{" "}
              <a href="tel:+256704302335" className="text-blue-600 dark:text-blue-400 hover:underline">
                +256 704 302 335
              </a>
              .
            </p>
            <p>
              This notice explains how we handle personal data when you visit{" "}
              <a
                href="https://oakitsolutionsandsupplies.com"
                className="text-blue-600 dark:text-blue-400 hover:underline break-words"
              >
                https://oakitsolutionsandsupplies.com
              </a>
              , subscribe to or read the OAK IS&amp;S Journal, use our client portals, or use our
              products and related services. For business customers, the customer is normally the
              data controller for personal data in its tenant/business records and OAK IT Solutions
              and Supplies Ltd acts as a data processor under the customer contract; for our own
              website, accounts, newsletter, support and security data, OAK is the data controller.
            </p>
          </section>

          <section aria-labelledby="data-we-collect">
            <h2 id="data-we-collect" className="text-2xl font-semibold mb-3">
              2. Personal data we collect
            </h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>Contact and account data:</strong> name, business name, email address,
                phone number, role, login credentials (stored using secure hashing), and
                authentication/MFA settings and recovery data.
              </li>
              <li>
                <strong>Customer content and business records:</strong> data you or your
                organisation enter or upload into our products, such as sales, inventory, invoices,
                accounting entries, claims records, quiz/school records, documents and other files,
                processed on the customer&apos;s instructions.
              </li>
              <li>
                <strong>Communications:</strong> messages sent through our contact forms, support
                requests, emails and other correspondence.
              </li>
              <li>
                <strong>Newsletter data:</strong> email address, subscription/confirmation status,
                preferences and, where enabled, delivery/engagement information.
              </li>
              <li>
                <strong>Technical and security data:</strong> IP address, device/browser
                information, timestamps, request and security logs, session/cookie data, error
                diagnostics (for example application error reports) and backup metadata.
              </li>
            </ul>
          </section>

          <section aria-labelledby="how-we-use-data">
            <h2 id="how-we-use-data" className="text-2xl font-semibold mb-3">
              3. How and why we use personal data
            </h2>
            <p className="mb-3">We use personal data to:</p>
            <ul className="list-disc pl-6 space-y-2 mb-3">
              <li>provide, operate and maintain our services, accounts and customer environments;</li>
              <li>
                authenticate users, enforce access controls and MFA, prevent fraud, abuse and
                denial-of-service attacks, and keep our systems secure;
              </li>
              <li>respond to enquiries, provide support and send service messages;</li>
              <li>
                send the OAK IS&amp;S Journal and marketing communications where you have
                subscribed or where permitted by law, with an unsubscribe option in every email;
              </li>
              <li>manage billing, contracts, legal obligations and records;</li>
              <li>monitor reliability, troubleshoot errors and improve our products and websites;</li>
              <li>comply with applicable law and lawful requests.</li>
            </ul>
            <p>
              Lawful bases include performance of a contract, our legitimate interests in running
              and securing our services, consent (for example for optional marketing), and
              compliance with legal obligations. You may withdraw consent at any time without
              affecting processing that already took place.
            </p>
          </section>

          <section aria-labelledby="sharing">
            <h2 id="sharing" className="text-2xl font-semibold mb-3">
              4. Sharing and service providers
            </h2>
            <p className="mb-3">
              We do not sell or rent personal data. We share it only as needed with service
              providers and processors that help us operate our services under appropriate
              confidentiality and data-protection terms, including cloud and production hosting
              (for example Contabo and Oracle Cloud Infrastructure), website hosting (Vercel), DNS,
              CDN, security and backup storage (Cloudflare), email delivery and mailboxes (Zoho),
              source code/CI hosting (GitHub), application error monitoring (Sentry), and
              testing/QA environments (Instabox, used for testing only and not with production
              client data).
            </p>
            <p>
              We may also disclose data to professional advisers, authorities where required by law,
              or in connection with a lawful business transaction. Some providers may process data
              outside Uganda; where that happens we take contractual, organisational and technical
              steps required by applicable law and monitor Uganda&apos;s cross-border data
              requirements.
            </p>
          </section>

          <section aria-labelledby="cookies">
            <h2 id="cookies" className="text-2xl font-semibold mb-3">
              5. Cookies and similar technologies
            </h2>
            <p>
              We use essential cookies and similar technologies for login sessions, security, load
              balancing and remembering preferences. Cloudflare and our hosting providers may
              process technical/security data to protect the sites. Where we use optional analytics,
              it is to understand aggregate service usage; we do not use cookies for advertising or
              sell cookie data. You can control cookies in your browser; blocking essential cookies
              may prevent login or parts of the service working.
            </p>
          </section>

          <section aria-labelledby="retention">
            <h2 id="retention" className="text-2xl font-semibold mb-3">
              6. How long we keep data
            </h2>
            <p>
              We keep account and contract data for the duration of our relationship and for
              legal/accounting requirements. Customer tenant data is kept for the contract term and
              deleted on written request in accordance with the contract and our backup rotation.
              Newsletter data is kept until you unsubscribe or withdraw consent. Security/technical
              logs and error diagnostics are kept for a limited period for security and
              troubleshooting. Backup copies are retained on a short rotation and expire
              automatically. Some data may be kept longer where required by law.
            </p>
          </section>

          <section aria-labelledby="security">
            <h2 id="security" className="text-2xl font-semibold mb-3">
              7. Security
            </h2>
            <p>
              We use HTTPS/TLS in transit, access controls, least-privilege permissions, MFA for
              privileged users, monitoring, and backups. No method of transmission or storage is
              completely secure; please report any security concern to{" "}
              <a
                href="mailto:info@oakitsolutionsandsupplies.com"
                className="text-blue-600 dark:text-blue-400 hover:underline"
              >
                info@oakitsolutionsandsupplies.com
              </a>
              .
            </p>
          </section>

          <section aria-labelledby="your-rights">
            <h2 id="your-rights" className="text-2xl font-semibold mb-3">
              8. Your rights
            </h2>
            <p>
              Subject to applicable law (including the Uganda Data Protection and Privacy Act,
              2019), you may ask to access, correct or delete personal data, restrict or object to
              certain processing, request portability, or withdraw consent. Contact{" "}
              <a
                href="mailto:info@oakitsolutionsandsupplies.com"
                className="text-blue-600 dark:text-blue-400 hover:underline"
              >
                info@oakitsolutionsandsupplies.com
              </a>
              ; we may need to verify your identity and, where a business customer is the
              controller, may route the request to that customer. We respond within the time
              required by applicable law. You may also complain to the Personal Data Protection
              Office (PDPO), Uganda (
              <a
                href="https://www.pdpo.go.ug"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 dark:text-blue-400 hover:underline"
              >
                www.pdpo.go.ug
              </a>
              ); we would appreciate the chance to address concerns first.
            </p>
          </section>

          <section aria-labelledby="children">
            <h2 id="children" className="text-2xl font-semibold mb-3">
              9. Children
            </h2>
            <p>
              Our websites and general services are not directed to children under 18. Where schools
              or education providers use QuizAI or similar products, personal data of students and
              minors is handled under the agreement with the school/provider and their instructions;
              parents/guardians should contact the school/provider first.
            </p>
          </section>

          <section aria-labelledby="changes">
            <h2 id="changes" className="text-2xl font-semibold mb-3">
              10. Changes to this notice
            </h2>
            <p>
              We may update this policy to reflect changes in our services or legal requirements.
              The Effective date/Last updated date at the top will change when we do; material
              changes will be communicated as appropriate.
            </p>
          </section>

          <section aria-labelledby="contact">
            <h2 id="contact" className="text-2xl font-semibold mb-3">
              11. Contact us
            </h2>
            <address className="not-italic space-y-1">
              <p>OAK IT Solutions and Supplies Ltd</p>
              <p>Central Road, next to Total Bahai, Kampala, Uganda</p>
              <p>
                Email:{" "}
                <a
                  href="mailto:info@oakitsolutionsandsupplies.com"
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                >
                  info@oakitsolutionsandsupplies.com
                </a>
              </p>
              <p>
                Phone:{" "}
                <a href="tel:+256704302335" className="text-blue-600 dark:text-blue-400 hover:underline">
                  +256 704 302 335
                </a>
              </p>
            </address>
          </section>

          <p className="text-sm text-gray-600 dark:text-gray-400 pt-4 border-t border-gray-300 dark:border-gray-700">
            <Link href="/" className="text-blue-600 dark:text-blue-400 hover:underline">
              Back to home
            </Link>
          </p>
        </div>
      </article>
    </main>
  );
};

export default PrivacyPolicy;
