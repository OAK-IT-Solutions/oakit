import React from 'react';
import Link from 'next/link';
import Logo from '@/components/component/Logo';

const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-gray-100 dark:bg-gray-950 text-gray-900 dark:text-gray-50 border-t border-gray-200 dark:border-white/[0.06]">
      <div className="container mx-auto px-4 sm:px-6 md:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Logo />
              <span className="text-lg font-semibold">OAK IT Solutions</span>
            </div>
            <p className="text-gray-600 dark:text-gray-400 text-sm max-w-xs leading-relaxed">
              Empowering businesses with innovative IT solutions and full-stack development training.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <h3 className="text-lg font-semibold">Navigation</h3>
            <nav className="flex flex-col gap-2 text-sm">
              <Link href="/#services" className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200 w-fit">
                Services
              </Link>
              <Link href="/about-us" className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200 w-fit">
                About
              </Link>
              <Link href="/products" className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200 w-fit">
                Products
              </Link>
              <Link href="/blog" className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200 w-fit">
                Blog
              </Link>
              <Link href="/pricing" className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200 w-fit">
                Pricing
              </Link>
              <Link href="/#contactUs" className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200 w-fit">
                Contact
              </Link>
              <Link href="/#full-stack-course" className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200 w-fit">
                Bootcamp
              </Link>
              <Link href="https://dashboard.oakitsolutionsandsupplies.com/auth/login" target="_blank" rel="noopener noreferrer" className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200 w-fit">
                Sign In
              </Link>
              <Link href="https://dashboard.oakitsolutionsandsupplies.com/auth/register" target="_blank" rel="noopener noreferrer" className="text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 transition-colors duration-200 w-fit font-medium">
                Get Started →
              </Link>
            </nav>
          </div>

          <div className="flex flex-col gap-4">
            <h3 className="text-lg font-semibold">Products</h3>
            <nav className="flex flex-col gap-2 text-sm">
              <a href="https://pos.oakitsolutionsandsupplies.com/" target="_blank" rel="noopener noreferrer" className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200 w-fit">
                ClassicPOS Cloud
              </a>
              <a href="https://pos.oakitsolutionsandsupplies.com/#desktop-app" target="_blank" rel="noopener noreferrer" className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200 w-fit">
                ClassicPOS Desktop
              </a>
              <a href="https://dashboard.oakitsolutionsandsupplies.com/dashboard/desktop" target="_blank" rel="noopener noreferrer" className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200 w-fit">
                Sell &amp; Purchase apps
              </a>
              <a href="https://claimspro.oakitsolutionsandsupplies.com/" target="_blank" rel="noopener noreferrer" className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200 w-fit">
                ClaimsPro
              </a>
              <a href="https://quizapp.oakitsolutionsandsupplies.com/" target="_blank" rel="noopener noreferrer" className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200 w-fit">
                QuizAI
              </a>
              <Link href="/products" className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200 w-fit">
                View All Products
              </Link>
            </nav>
          </div>

          <div className="flex flex-col gap-4">
            <h3 className="text-lg font-semibold">Contact</h3>
            <div className="flex flex-col gap-2 text-sm text-gray-600 dark:text-gray-400">
              <p>Central Road, next to Total Bahai, Kampala, Uganda</p>
              <p>Phone: (256) 704 302 335</p>
              <p>Email: info@oakitsolutionsandsupplies.com</p>
            </div>

            <div className="flex items-center gap-4 mt-2">
              <a
                href="https://www.linkedin.com/in/okello-kenneth-george/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200"
                aria-label="LinkedIn"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
              </a>
              <a
                href="https://pos.oakitsolutionsandsupplies.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200"
                aria-label="ClassicPOS product site"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-200 dark:border-white/[0.06] py-4">
        <div className="container mx-auto px-4 sm:px-6 md:px-6 flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-2 text-sm text-gray-500 dark:text-gray-500">
          <p>&copy; {new Date().getFullYear()} OAK IT Solutions and Supplies Ltd. All rights reserved.</p>
          <Link
            href="/privacy"
            className="hover:text-gray-900 dark:hover:text-white transition-colors duration-200"
          >
            Privacy Policy
          </Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
