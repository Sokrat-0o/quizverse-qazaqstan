import type { Lang } from '../types/quiz';
import { translate } from '../i18n';
import { Plate } from './DesignSystem';

const ASCII_ARCH = `[Browser / Mobile (React + Vite + Tailwind + Web Speech API)]
        │                         │
   HTTPS REST (/api/*)       WebSocket (/ws)
        │                         │
[Express + ws Server (port 3000, server-authoritative timers)]
   ├── /api/quizzes (CRUD)
   ├── /api/rooms/:pin (PIN + polling fallback)
   ├── /api/challenges (Async share codes)
   └── /api/leaderboard (Batched updates)
        │
[Production Target: PostgreSQL + Prisma  |  Redis (PIN rooms/timers)  |  MinIO/S3]`;

const PRISMA_SCHEMA = `model User {
  id           String   @id @default(cuid())
  email        String?  @unique
  nickname     String
  role         Role     @default(PLAYER)
  createdAt    DateTime @default(now())
  games        Game[]
  achievements UserAchievement[]
}

model Category {
  id        String         @id @default(cuid())
  slug      String         @unique // leksika | grammatika | maqal | tarih | geografiya
  nameKk    String
  banks     QuestionBank[]
}

model QuestionBank {
  id         String     @id @default(cuid())
  title      String
  categoryId String
  category   Category   @relation(fields: [categoryId], references: [id])
  questions  Question[]
  @@index([categoryId])
}

model Question {
  id           String           @id @default(cuid())
  bankId       String
  type         String           // single | multi | true_false | text | audio | image | matching | sorting
  prompt       String
  timeLimitSec Int              @default(20)
  basePoints   Int              @default(1000)
  options      QuestionOption[]
  answers      Answer[]
  @@index([bankId])
}

model GameSession {
  id          String          @id @default(cuid())
  pin         String          @unique
  gameId      String
  phase       String          @default("lobby")
  players     SessionPlayer[]
  answers     Answer[]
  startedAt   DateTime?
  @@index([pin])
}

model Answer {
  id         String      @id @default(cuid())
  sessionId  String
  playerId   String
  questionId String
  isCorrect  Boolean
  elapsedMs  Int
  points     Int
  session    GameSession @relation(fields: [sessionId], references: [id])
  question   Question    @relation(fields: [questionId], references: [id])
  @@index([sessionId, playerId, questionId])
}`;

const DOCKER_COMPOSE = `services:
  web:
    build: .
    ports: ["3000:3000"]
    environment:
      - DATABASE_URL=postgresql://qv:qv@db:5432/quizverse
      - REDIS_URL=redis://redis:6379
    depends_on: [db, redis]
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: quizverse
      POSTGRES_USER: qv
      POSTGRES_PASSWORD: qv
    volumes: [pgdata:/var/lib/postgresql/data]
  redis:
    image: redis:7-alpine
  minio:
    image: minio/minio
    command: server /data --console-address ":9001"
    ports: ["9000:9000", "9001:9001"]
volumes:
  pgdata:`;

export default function DocsView({ lang }: { lang: Lang }) {
  const tr = (key: Parameters<typeof translate>[1]) => translate(lang, key);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-20 space-y-6">
      <div>
        <p className="text-xs font-display font-black uppercase text-[#2E9CA6]">
          {tr('docs.eyebrow')}
        </p>
        <h2 className="font-display font-black uppercase text-3xl sm:text-4xl text-[#2B2B2B]">
          {tr('docs.title')}
        </h2>
      </div>

      <Plate className="p-5 bg-[#FFFDF7] space-y-2">
        <h3 className="font-display font-black uppercase text-lg">{tr('docs.sec1')}</h3>
        <pre className="p-4 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-xs overflow-x-auto font-mono leading-relaxed">
          {ASCII_ARCH}
        </pre>
      </Plate>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Plate className="p-5 bg-[#FFFDF7] space-y-2">
          <h3 className="font-display font-black uppercase text-base">{tr('docs.sec2')}</h3>
          <ul className="text-xs font-mono space-y-1.5 text-[#2B2B2B]">
            <li><strong>GET</strong> /api/health — {tr('docs.rest.health')}</li>
            <li><strong>GET / POST</strong> /api/quizzes — {tr('docs.rest.quizzes')}</li>
            <li><strong>DELETE</strong> /api/quizzes/:id — {tr('docs.rest.delete')}</li>
            <li><strong>GET / POST</strong> /api/leaderboard — {tr('docs.rest.leaderboard')}</li>
            <li><strong>POST</strong> /api/rooms — {tr('docs.rest.rooms')}</li>
            <li><strong>POST</strong> /api/rooms/:pin/join — {tr('docs.rest.join')}</li>
            <li><strong>POST</strong> /api/rooms/:pin/answer — {tr('docs.rest.fallback')}</li>
            <li><strong>POST / GET</strong> /api/challenges/:code — {tr('docs.rest.challenge')}</li>
          </ul>
        </Plate>

        <Plate className="p-5 bg-[#FFFDF7] space-y-2">
          <h3 className="font-display font-black uppercase text-base">{tr('docs.sec3')}</h3>
          <ul className="text-xs font-mono space-y-1.5 text-[#2B2B2B]">
            <li><strong>room:subscribe</strong> — {tr('docs.ws.subscribe')}</li>
            <li><strong>lobby:update</strong> — {tr('docs.ws.lobby')}</li>
            <li><strong>host:start / question:show</strong> — {tr('docs.ws.start')}</li>
            <li><strong>answer:submit</strong> — {tr('docs.ws.answer')}</li>
            <li><strong>leaderboard:update</strong> — {tr('docs.ws.leaderboard')}</li>
            <li><strong>host:reveal / question:results</strong> — {tr('docs.ws.reveal')}</li>
            <li><strong>host:next / session:end</strong> — {tr('docs.ws.end')}</li>
          </ul>
        </Plate>
      </div>

      <Plate className="p-5 bg-[#FFFDF7] space-y-2">
        <h3 className="font-display font-black uppercase text-lg">{tr('docs.sec4')}</h3>
        <pre className="p-4 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-xs overflow-x-auto font-mono leading-relaxed max-h-[340px]">
          {PRISMA_SCHEMA}
        </pre>
      </Plate>

      <Plate className="p-5 bg-[#FFFDF7] space-y-2">
        <h3 className="font-display font-black uppercase text-lg">{tr('docs.sec5')}</h3>
        <pre className="p-4 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-xs overflow-x-auto font-mono leading-relaxed">
          {DOCKER_COMPOSE}
        </pre>
      </Plate>

      <Plate className="p-5 bg-[#FFFDF7] space-y-2">
        <h3 className="font-display font-black uppercase text-lg">{tr('docs.sec6')}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-medium">
          <div className="border-2 border-[#2B2B2B] bg-[#8FBF6A]/30 p-2.5">{tr('docs.opt.1')}</div>
          <div className="border-2 border-[#2B2B2B] bg-[#8FBF6A]/30 p-2.5">{tr('docs.opt.2')}</div>
          <div className="border-2 border-[#2B2B2B] bg-[#8FBF6A]/30 p-2.5">{tr('docs.opt.3')}</div>
          <div className="border-2 border-[#2B2B2B] bg-[#8FBF6A]/30 p-2.5">{tr('docs.opt.4')}</div>
          <div className="border-2 border-[#2B2B2B] bg-[#8FBF6A]/30 p-2.5">{tr('docs.opt.5')}</div>
          <div className="border-2 border-[#2B2B2B] bg-[#8FBF6A]/30 p-2.5">{tr('docs.opt.6')}</div>
        </div>
      </Plate>
    </div>
  );
}
