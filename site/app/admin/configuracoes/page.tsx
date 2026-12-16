import Link from "next/link";
import { readFile, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { requireAdmin, verifyAdminOrigin } from "../../../lib/admin-auth";
import { projectPreviews } from "../../projects";

const file = "free/config.json";
async function save(form: FormData) {
  "use server";
  await verifyAdminOrigin();
  await requireAdmin();
  const whatsapp = String(form.get("whatsapp") ?? "").trim();
  const titles: Record<string,string> = {};
  const approved: string[] = [];
  for (const {slug} of projectPreviews) {
    titles[slug] = String(form.get(slug) ?? "").trim();
    if (!titles[slug] || titles[slug].length > 160) redirect("/admin/configuracoes?erro=1");
    if (form.has("show-" + slug)) approved.push(slug);
  }
  if (whatsapp && !/^55[1-9]\d9\d{8}$/.test(whatsapp)) redirect("/admin/configuracoes?erro=1");
  const temp = file + "." + randomUUID() + ".tmp";
  await writeFile(temp, JSON.stringify({whatsapp,approved,titles,indexable:form.has("indexable")},null,2)+"\n",{flag:"wx"});
  await rename(temp,file);
  redirect("/admin/configuracoes?salvo=1");
}

export default async function Settings({searchParams}: PageProps<"/admin/configuracoes">) {
  await requireAdmin();
  const config = JSON.parse(await readFile(file,"utf8"));
  const params = await searchParams;
  return <>
    <Link href="/admin">Voltar aos projetos</Link>
    <h1>Configurações do site</h1>
    <p>As mudanças ficam neste computador. Para atualizar o site, envie o arquivo free/config.json ao GitHub e aguarde a nova publicação.</p>
    <p>Ocultar um projeto retira a página e a imagem da próxima versão estática. O repositório público e cópias anteriores continuam acessíveis.</p>
    {params.salvo && <p role="status">Configurações salvas localmente.</p>}
    {params.erro && <p role="alert">Confira os títulos e o número com 55, DDD e celular.</p>}
    <form className="admin-form" action={save}>
      <label>WhatsApp público (55, DDD e celular, sem espaços)<input name="whatsapp" type="tel" maxLength={13} defaultValue={config.whatsapp}/></label>
      <label className="panel-checkbox"><input type="checkbox" name="indexable" defaultChecked={config.indexable}/>Permitir indexação em buscadores</label>
      <p>Desativar a indexação não restringe o acesso por link.</p>
      {projectPreviews.map(({slug,provisionalTitle}) => <fieldset key={slug}>
        <legend>{provisionalTitle}</legend>
        <label>Título<input required maxLength={160} name={slug} defaultValue={config.titles[slug] ?? provisionalTitle}/></label>
        <label className="panel-checkbox"><input type="checkbox" name={"show-"+slug} defaultChecked={config.approved.includes(slug)}/>Mostrar no site</label>
      </fieldset>)}
      <button className="button panel-button" type="submit">Salvar neste computador</button>
    </form>
  </>;
}
