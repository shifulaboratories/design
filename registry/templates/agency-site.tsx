/**
 * Agency site starter kit · Ledger theme
 *
 * A one-page marketing site for a studio or consultancy: manifesto hero, client
 * logos, services, process, selected work, a before-and-after, quotes, questions
 * and a contact form.
 *
 * Use when: launching a marketing site for an agency, studio or consultancy that sells services.
 *
 * Install: npx shadcn@latest add https://design.shifulab.com/r/template-agency-site.json
 * Swap the copy below for your own. The contact form posts nowhere until you wire it up.
 */
import { Bot, Database, Globe, LineChart, Workflow, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CompareTable } from "@/components/ui/compare-table";
import { Faq } from "@/components/ui/faq";
import { FeatureGrid } from "@/components/ui/feature-grid";
import { Hero } from "@/components/ui/hero";
import { IndexList } from "@/components/ui/index-list";
import { Field, Input } from "@/components/ui/input";
import { LogoCloud } from "@/components/ui/logo-cloud";
import { Navbar } from "@/components/ui/navbar";
import { SiteFooter } from "@/components/ui/site-footer";
import { StatCard } from "@/components/ui/stat-card";
import { Steps } from "@/components/ui/steps";
import { TestimonialWall } from "@/components/ui/testimonial-wall";

const brand = "Northline";

export default function AgencySitePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        brand={brand}
        links={[
          { label: "Services", href: "#services" },
          { label: "Work", href: "#work" },
          { label: "Process", href: "#process" },
          { label: "Questions", href: "#faq" },
        ]}
        cta={{ label: "Book a call", href: "#contact" }}
      />

      <Hero
        eyebrow="Websites, CRMs and automation for service businesses"
        title={["Less admin.", "More booked work.", "Built in weeks."]}
        description="We build the website that brings people in, the CRM that keeps track of them and the automations that do the follow-up, so your team spends the day on the work customers pay for."
        primary={{ label: "Book a 20-minute call", href: "#contact" }}
        secondary={{ label: "See the work", href: "#work" }}
        aside={
          <div className="flex flex-col gap-3">
            <StatCard label="Hours of admin saved per client, per week" value="14" unit="hrs" tone="success" progress={70} segments={10} />
            <StatCard label="Average time from kickoff to launch" value="5" unit="weeks" progress={50} segments={10} />
          </div>
        }
      />

      <LogoCloud
        label="Trusted by teams in trades, health and law"
        items={["Brightwater Plumbing", "Harbor Family Dental", "Osei & Lane LLP", "Cedar Park Vets", "Summit Roofing", "Lakeside Physio"]}
      />

      <div id="services">
        <FeatureGrid
          eyebrow="What we build"
          title="One partner for the site, the system behind it and the busywork in between."
          features={[
            { icon: <Globe />, title: "Websites that book", description: "Fast, clear sites with online booking, quote forms and local SEO set up properly." },
            { icon: <Database />, title: "CRM buildouts", description: "Pipelines, customer records and reports in a CRM your team actually opens." },
            { icon: <Workflow />, title: "Workflow automation", description: "Reminders, follow-ups, intake and invoicing that run without anyone pressing go." },
            { icon: <Bot />, title: "AI assistants", description: "Answer common questions and draft replies from your own documents, with a person in the loop." },
            { icon: <LineChart />, title: "Reporting", description: "One dashboard for leads, jobs and cash, instead of four spreadsheets." },
            { icon: <Wrench />, title: "Ongoing support", description: "A monthly plan for changes, new automations and someone to call." },
          ]}
        />
      </div>

      <div id="process">
        <Steps
          eyebrow="How we work"
          title="Three steps, fixed price, no surprises."
          description="Every project starts with your real workflow, not a template, and ends with your team trained on what we built."
          steps={[
            { title: "Map the work", description: "A half-day session to see how leads, jobs and money move today, and where time leaks." },
            { title: "Build and connect", description: "Site, CRM and automations built together, tested on real jobs before anyone switches over." },
            { title: "Hand over and improve", description: "Training, documentation and a 30-day check to tune what the numbers say." },
          ]}
        />
      </div>

      <section id="work" className="mx-auto max-w-6xl px-5 py-16 md:py-24">
        <p className="label mb-3 text-muted">Selected work</p>
        <h2 className="display mb-10 max-w-2xl text-4xl md:text-5xl">Recent projects</h2>
        <IndexList
          entries={[
            { title: "Brightwater Plumbing", description: "Website, job CRM and missed-call text-back. Reply time went from hours to minutes.", meta: "Trades · CRM", status: { label: "Live", tone: "success" }, href: "#" },
            { title: "Harbor Family Dental", description: "New site with online booking and a client portal for the practice owners.", meta: "Health · Website", status: { label: "Live", tone: "success" }, href: "#" },
            { title: "Osei & Lane LLP", description: "Intake form to matter in one step, with conflict checks run automatically.", meta: "Law · Automation", status: { label: "Live", tone: "success" }, href: "#" },
            { title: "Cedar Park Vets", description: "Reminder and recall automations across three clinics.", meta: "Health · Automation", status: { label: "Building", tone: "accent" } },
          ]}
        />
      </section>

      <CompareTable
        eyebrow="Before and after"
        title="Same team."
        titleMuted="Half the admin."
        description="What a week at a typical client looks like once the site, CRM and automations work together."
        beforeLabel="Before"
        afterLabel="After Northline"
        rows={[
          { task: "New enquiry", before: "Voicemail, called back the next day", after: "Booked online or texted back within a minute" },
          { task: "Quotes", before: "Typed up at night, sent from a personal inbox", after: "Drafted from the job, sent and tracked in the CRM" },
          { task: "Follow-up", before: "Whoever remembers", after: "Automatic nudges until the customer says yes or no" },
          { task: "Invoices", before: "Fridays, by hand", after: "Sent when the job closes, chased automatically" },
        ]}
      />

      <TestimonialWall
        eyebrow="Clients"
        title="Owners who got their evenings back."
        items={[
          { quote: "The phone used to run our day. Now the website books most jobs and the CRM tells us who to call.", name: "Dan Mercer", role: "Owner", company: "Brightwater Plumbing", metric: "Reply time 2h → 11m" },
          { quote: "Patients book themselves at 10pm. Our front desk finally has time for the people in the room.", name: "Dr. Amara Osei", role: "Practice owner", company: "Harbor Family Dental" },
          { quote: "Intake used to take a paralegal half a day per matter. It takes minutes, and nothing gets missed.", name: "Rachel Lane", role: "Partner", company: "Osei & Lane LLP", metric: "6 hrs saved per matter" },
        ]}
      />

      <div id="faq">
        <Faq
          eyebrow="Questions"
          title="Before we talk."
          items={[
            { q: "How much does a project cost?", a: "Most projects are fixed price and quoted after the mapping session, so you know the number before we start." },
            { q: "Do we have to change our tools?", a: "Usually not. We start with what you already pay for and only suggest a switch when it clearly saves time or money." },
            { q: "How long does it take?", a: "A website takes three to five weeks. A CRM buildout with automations takes four to eight." },
            { q: "What happens after launch?", a: "You own everything. Most clients keep a small monthly plan for changes and new automations." },
          ]}
        />
      </div>

      <section id="contact" className="border-t border-border">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
          <div className="flex flex-col gap-4">
            <p className="label text-muted">Contact</p>
            <h2 className="display text-4xl md:text-5xl">Tell us where the time goes.</h2>
            <p className="max-w-md text-muted">
              Send a few lines about your business and we will come back within a day with times for a 20-minute call.
            </p>
          </div>
          <form className="flex flex-col gap-4 rounded-ui border border-border bg-surface p-6 shadow-ui">
            <Field label="Name">
              <Input name="name" placeholder="Jane Smith" />
            </Field>
            <Field label="Work email" hint="We reply within one working day.">
              <Input name="email" type="email" placeholder="jane@company.com" />
            </Field>
            <Field label="What should we fix first?">
              <Input name="message" placeholder="Missed calls, slow quotes, messy CRM…" />
            </Field>
            <Button type="submit" className="w-full">Book a call</Button>
          </form>
        </div>
      </section>

      <SiteFooter
        brand={brand}
        tagline="Websites, CRMs and automation for service businesses."
        groups={[
          { title: "Services", links: [{ label: "Websites", href: "#services" }, { label: "CRM buildouts", href: "#services" }, { label: "Automation", href: "#services" }] },
          { title: "Studio", links: [{ label: "Work", href: "#work" }, { label: "Process", href: "#process" }, { label: "Contact", href: "#contact" }] },
        ]}
        legal={`© 2026 ${brand}`}
      />
    </div>
  );
}
