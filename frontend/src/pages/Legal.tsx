import type { ReactNode } from "react";

import PageHeader from "../components/common/PageHeader";
import Reveal from "../components/common/Reveal";

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-10 first:mt-0">
      <h2 className="font-serif text-2xl text-ivory">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-warmgray">{children}</div>
    </div>
  );
}

export function Privacy() {
  return (
    <main>
      <PageHeader
        eyebrow="The House Rules"
        title="Privacy"
        image="/images/interior-two.jpg"
        intro="What the house holds about its guests, why, and for how long — in plain language."
      />
      <section className="py-20">
        <div className="container-x max-w-3xl">
          <Reveal>
            <Block title="What we hold">
              <p>
                When you reserve, we hold your name, email, phone number and
                anything you write in the special-requests field. When you
                write to us, we hold your message. When you join the season's
                letter, we hold your email address — nothing more.
              </p>
            </Block>
            <Block title="Why we hold it">
              <p>
                To keep your table, to answer you, and to send the letter you
                asked for. Your details are never sold, rented or shared for
                marketing, and this site runs no advertising trackers.
              </p>
            </Block>
            <Block title="How long we keep it">
              <p>
                Reservation details are kept for the season of your visit and
                then removed. The letter's list keeps your address only until
                you unsubscribe or write to us.
              </p>
            </Block>
            <Block title="Your rights">
              <p>
                Write to the house at any time and we will show you what we
                hold, correct it, or delete it — as you ask.
              </p>
            </Block>
            <Block title="A note on this site">
              <p>
                Maison Élégance is a demonstration brand. This page describes,
                honestly and in full, how the house would handle a guest's
                details.
              </p>
            </Block>
          </Reveal>
        </div>
      </section>
    </main>
  );
}

export function Terms() {
  return (
    <main>
      <PageHeader
        eyebrow="The House Rules"
        title="Terms"
        image="/images/table-setting.jpg"
        intro="The small print, kept small: how reservations, the private room and gift cards work."
      />
      <section className="py-20">
        <div className="container-x max-w-3xl">
          <Reveal>
            <Block title="Reservations">
              <p>
                A booking is confirmed only when you receive a confirmation
                code on this site. Every table is yours for a two-hour
                seating, and the house holds a table for fifteen minutes past
                the booked hour.
              </p>
            </Block>
            <Block title="Cancellations">
              <p>
                Cancel without charge on the Reservations page, using your
                confirmation code and email — as early as you can, so the
                table can be given to another guest.
              </p>
            </Block>
            <Block title="The private room">
              <p>
                The private room seats eight around one table. A menu is
                written for each occasion, and the details are agreed by
                email before the evening.
              </p>
            </Block>
            <Block title="Gift cards">
              <p>
                Gift cards are valid for twelve months from the date of
                issue and may be used against any menu, including the
                tasting. They are not exchangeable for cash.
              </p>
            </Block>
            <Block title="Prices">
              <p>
                Prices are in euros and change with the market and the
                season. The tasting menu is served to the whole table.
              </p>
            </Block>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
