import AboutClosing from './AboutClosing';
import TravelHistory from './TravelHistory';
import LittleMe from './LittleMe';
import CountryGallery from './CountryGallery';
import Footer from '../../components/Footer';
import OffDuty from './OffDuty';
import styles from './hero.module.css';

export const metadata = {
  title: 'About — Zanathmar',
  description: 'A little bit about Izzan: developer, storyteller, and occasional overpacker.',
};

export default function AboutPage() {
  return (
    <>
      <main className="bg-[#111112] text-black">
        <section className="relative isolate overflow-hidden text-white" aria-labelledby="about-title">
          <h1 id="about-title" className="relative h-[calc(54px+61vw)] md:h-[22.2vw]">
            <span className="sr-only">Off Screen</span>
            <span
              className={`${styles.off} absolute left-[9vw] top-[54px] z-[1] block aspect-[650/370] w-[80vw]
                bg-contain bg-center bg-no-repeat
                md:-left-[5.15vw] md:-top-[1.69vw] md:w-[45.15vw]`}
              aria-hidden="true"
            />
            <span
              className={`${styles.screen} absolute bottom-0 right-[3.5vw] block h-[21vw] w-[93vw] bg-current
                md:right-[1.5vw] md:h-[15.45vw] md:w-[66vw]`}
              aria-hidden="true"
            />
          </h1>
          <div
            className="mx-[4vw] mt-[3vw] flex justify-between font-condensed text-[max(22px,5vw)] font-semibold
              uppercase leading-none tracking-[-.02em]
              md:ml-[49.5vw] md:mr-[3.2vw] md:mt-[1.1vw] md:text-[max(22px,2.25vw)]"
          >
            <span>18 Y.O</span>
            <span className={styles.location}>Jakarta, IDN</span>
          </div>

          <div
            className="items-center gap-[6vw] px-[5vw] py-12 text-pretty text-[clamp(1rem,1.17vw,1.5rem)]
              leading-[1.55] text-paper-body grid-cols-[1fr_1fr]
              md:grid md:px-[4vw] md:pb-[8vw] md:pt-[7vw]"
          >
            <div>
              <p className="text-[max(.7rem,.7vw)] font-bold uppercase">Origin story</p>
              <h2
                className="mb-[1.2rem] mt-[.7rem] text-balance text-[max(2rem,6vw)] font-medium leading-[1.06]
                  tracking-[-.045em] text-white
                  md:mb-0 md:mt-[1.05vw] md:text-[max(2rem,3.65vw)]"
              >
                Just a kid from Jakarta who loved <em
                  className="font-times text-[1.09em] font-bold not-italic leading-[.95] tracking-tighter text-accent"
                >
                  exploring anything.
                </em>
              </h2>
            </div>
            <p>
              Alright, let&apos;s do this one last time. My name is Izzan Athmar. I study Software Engineering at IDN Boarding School, and for the past two years, I&apos;ve been turning ideas into code and growing as a software developer. I&apos;ve built websites, shipped projects, solved a lot of bugs, and probably created a few new ones along the way.
              The rest? Well... you&apos;re looking at it.
            </p>
          </div>
        </section>

        <AboutClosing />
        <TravelHistory />
        <LittleMe />
        <CountryGallery />
        <OffDuty />
      </main>
      <Footer />
    </>
  );
}
