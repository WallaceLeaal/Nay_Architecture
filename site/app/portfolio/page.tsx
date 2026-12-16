import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listPublishedProjects, pageSize } from "../../lib/project-store";

export const metadata: Metadata = {
  title: "Portfólio | Nayara Leal",
  description: "Projetos de arquitetura e interiores de Nayara Leal.",
};

export default async function PortfolioPage({ searchParams }: PageProps<"/portfolio">) {
  const raw = (await searchParams).pagina ?? "1";
  if (typeof raw !== "string" || !/^[1-9]\d{0,4}$/.test(raw)) notFound();
  const page = Number(raw);
  const rows = await listPublishedProjects(page);
  if (page > 1 && !rows.length) notFound();
  const projects = rows.slice(0, pageSize);
  return (
    <>
      <h1>Portfólio</h1>
      {projects.length ? (
        <div className="project-grid portfolio-grid">
          {projects.map((project) => (
            <Link className="project portfolio-card" href={`/portfolio/${project.slug}`} prefetch={false} key={project.id}>
              {project.capa_id && <Image src={`/projeto-foto/${project.capa_id}?tamanho=mini`} alt={project.capa_alt ?? ""}
                width={640} height={480} unoptimized />}
              <p className="label">{project.categoria}</p>
              <h2>{project.titulo}</h2>
            </Link>
          ))}
        </div>
      ) : <p className="portfolio-empty">Nenhum projeto publicado no momento.</p>}
      {(page > 1 || rows.length > pageSize) && (
        <nav aria-label="Páginas de projetos">
          {page > 1 && <Link prefetch={false} href={page === 2 ? "/portfolio" : `/portfolio?pagina=${page - 1}`}>Anterior</Link>}
          <span aria-current="page"> · Página {page} · </span>
          {rows.length > pageSize && <Link prefetch={false} href={`/portfolio?pagina=${page + 1}`}>Próxima</Link>}
        </nav>
      )}
    </>
  );
}
