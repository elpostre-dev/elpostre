# Pasteleria el Postre

Welcome to the repository for **Pasteleria el Postre**, an online store for cakes and other products based in Monterrey, Mexico. This website was created using Next.js 14, Tailwind CSS, and TypeScript to replace an old site and introduce an online store feature.

## Overview

Pasteleria el Postre is a comprehensive online platform that not only showcases a variety of delicious cakes and products but also tells the story of our bakery. The website provides detailed information about our physical store and enables online purchases through a seamless and secure transaction process.

## Features

- **Online Store:** Customers can browse and purchase cakes and other products directly from the website.
- **Story and Information:** The website includes sections that detail the history of Pasteleria el Postre, along with information about our physical store location and offerings.
- **Secure Payments:** Integrated with Stripe to ensure secure and reliable online payments.
- **Admin Authentication:** Utilizes next-auth for secure admin access and management.
- **Email Notifications:** Uses nodemailer for sending order confirmations to customers.
- **Responsive Design:** Built with Tailwind CSS to ensure a responsive and aesthetically pleasing design on all devices.

## Tech Stack

- **Framework:** Next.js 14
- **Styling:** Tailwind CSS
- **Language:** TypeScript
- **UI Components:** shadcn/ui
- **Database:** PostgreSQL (Neon) with Prisma ORM v6
- **Authentication:** next-auth
- **Payments:** Stripe
- **Email:** nodemailer
- **Security:** bcrypt

## Local Setup (Node 22 + Prisma)

1. Use Node 22 before running commands:

```bash
nvm use 22
```

2. Install dependencies and generate Prisma client:

```bash
npm install
npm run prisma:generate
```

3. Verify migration state (safe check):

```bash
npm run prisma:migrate:deploy
```

> The project uses Prisma v6. For schema sync from the current Neon DB, use `npm run prisma:pull`.

## Deploy Notes

- Vercel build command should include Prisma client generation:

```bash
npx prisma generate && next build
```

## Development Process

The development of Pasteleria el Postre involved the following key steps:

1. **Requirement Analysis:** Understanding the needs of the bakery to replace the old site and introduce an online store feature.
2. **Design:** Creating wireframes and mockups to visualize the user interface and experience.
3. **Development:**
    - Setting up the Next.js framework and configuring TypeScript for type safety.
    - Designing the user interface with Tailwind CSS for a modern, responsive look.
    - Implementing shadcn/ui components for consistent and reusable UI elements.
    - Integrating Vercel/Postgres for database management.
    - Setting up next-auth for secure authentication of admin users.
    - Integrating Stripe for handling online payments securely.
    - Configuring nodemailer to handle email communications.
4. **Testing:** Conducting thorough testing to ensure all features work seamlessly across different devices and browsers.
5. **Deployment:** Hosting the website on Vercel with the domain https://elpostre.com.mx/.

## Conclusion

Pasteleria el Postre is a modern, feature-rich online platform that enhances the customer experience by providing an easy and secure way to purchase products online while also sharing the unique story of our bakery. The project leverages a robust tech stack to ensure reliability, security, and a great user experience.

We are committed to continuously improving the platform and welcome any feedback or suggestions to make Pasteleria el Postre even better.
