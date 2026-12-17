import Scroll from '@/components/Scroll';
import Interact from '@/components/Interact';
import Traveller from '@/components/Traveller';
import Tide from '@/components/Tide';
import Intro from '@/components/Intro';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import About from '@/components/About';
import Learn from '@/components/Learn';
import Lessons from '@/components/Lessons';
import Rental from '@/components/Rental';
import Gallery from '@/components/Gallery';
import Contact from '@/components/Contact';

export default function Page() {
  return (
    <>
      <a className="skip" href="#main">Skip to main content</a>
      <Intro />
      <Scroll />
      <Interact />
      <Header />
      <main id="main">
        <Hero />
        <Tide color="#a9d5e0" />
        <About />
        <Tide color="#07384a" />
        <Learn />
        <Tide color="#f4f9fa" />
        <Lessons />
        <Tide color="#d5ecf2" />
        <Rental />
        <Tide color="#02202f" />
        <Gallery />
        <Tide color="#ff7f2a" />
        <Contact />
      </main>
      <Traveller />
    </>
  );
}
