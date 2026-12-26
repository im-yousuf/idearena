import { Link } from 'react-router-dom'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { YutaCard } from '../components/YutaCard'

type ComingSoonPageProps = {
  title: string
  description: string
  phase?: string
}

export function ComingSoonPage({ title, description, phase = 'Coming soon' }: ComingSoonPageProps) {
  return (
    <main className="flex-1 max-w-3xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
      <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow self-start">
        <Icon name="rocket_launch" filled /> {phase}
      </span>
      <h1 className="font-display text-headline-lg-mobile lg:text-headline-lg text-ink">{title}</h1>
      <p className="font-body text-body-lg text-ink-muted">{description}</p>
      <YutaCard
        mood="thinking"
        message="We're building this step by step so every lesson and game is solid before it reaches your class."
      />
      <Link to="/home" className="self-start">
        <Button variant="violet" icon="arrow_back">Back to Home</Button>
      </Link>
    </main>
  )
}
