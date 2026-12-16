-- Alinha os códigos de referência cruzada na seção "Conexão com o Restante do Currículo"
-- dos conteúdos F1.2, F1.3 e F1.4 aos códigos oficiais do banco (RD3.x e IR6.x)
-- e vincula a referência oficial MDN HTTP ao tópico RD3.2.

do $$
declare
  v_user_id uuid;
  v_roadmap_id uuid;
  v_f12 uuid;
  v_f13 uuid;
  v_f14 uuid;
  v_rd32 uuid;
  v_mdn_res uuid;
begin
  select id into v_user_id
  from public.profiles
  where lower(email) = 'josuedev.trajano@gmail.com'
  limit 1;

  if v_user_id is null then
    return;
  end if;

  select id into v_roadmap_id
  from public.roadmaps
  where user_id = v_user_id
    and slug = 'formacao-soc-n1-blue-team-junior'
    and archived_at is null
  limit 1;

  if v_roadmap_id is null then
    return;
  end if;

  select id into v_f12 from public.topics where roadmap_id = v_roadmap_id and code = 'F1.2' and archived_at is null limit 1;
  select id into v_f13 from public.topics where roadmap_id = v_roadmap_id and code = 'F1.3' and archived_at is null limit 1;
  select id into v_f14 from public.topics where roadmap_id = v_roadmap_id and code = 'F1.4' and archived_at is null limit 1;
  select id into v_rd32 from public.topics where roadmap_id = v_roadmap_id and code = 'RD3.2' and archived_at is null limit 1;

  if v_f12 is not null then
    update public.topic_contents
    set body_markdown = replace(
      replace(body_markdown, '**R3.1 — Modelo OSI, TCP/IP e Sub-redes**', '**RD3.1 — Modelo OSI, TCP/IP e Sub-redes**'),
      '**DR6.3 / DR6.4 — CTI e Triagem de Malware**',
      '**IR6.5 / IR6.7 — CTI e Triagem de Malware**'
    )
    where user_id = v_user_id and topic_id = v_f12 and archived_at is null;
  end if;

  if v_f13 is not null then
    update public.topic_contents
    set body_markdown = replace(
      replace(body_markdown, '**R3.2 — Protocolos Críticos para SOC**', '**RD3.2 — Protocolos Críticos para SOC**'),
      '**DR6.2 — Detecção de Ataques Web em Logs e WAF**',
      '**IR6.3 — Detecção de Ataques Web em Logs e WAF**'
    )
    where user_id = v_user_id and topic_id = v_f13 and archived_at is null;
  end if;

  if v_f14 is not null then
    update public.topic_contents
    set body_markdown = replace(
      replace(body_markdown, '**R3.3 — Arquitetura e Controles de Rede**', '**RD3.3 — Arquitetura e Controles de Rede**'),
      '**DR6.4 — Triagem de Malware e Sandboxes**',
      '**IR6.7 — Triagem de Malware e Sandboxes**'
    )
    where user_id = v_user_id and topic_id = v_f14 and archived_at is null;
  end if;

  select id into v_mdn_res
  from public.resources
  where user_id = v_user_id
    and url = 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview'
    and archived_at is null
  limit 1;

  if v_mdn_res is not null and v_rd32 is not null then
    insert into public.topic_resources (user_id, topic_id, resource_id, relation_role, sort_order)
    values (v_user_id, v_rd32, v_mdn_res, 'official_doc', 1)
    on conflict do nothing;
  end if;
end;
$$;
