--
-- PostgreSQL database dump
--

\restrict sGgOEHystTpqjjK6AMxoufXAVSWQDKOXvcNqZK7MIsloG7ZBgxNKk1JVuhCwegg

-- Dumped from database version 18.1 (Debian 18.1-1.pgdg13+2)
-- Dumped by pg_dump version 18.1 (Debian 18.1-1.pgdg13+2)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: ajsmartins
--

-- *not* creating schema, since initdb creates it


ALTER SCHEMA public OWNER TO ajsmartins;

--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: ajsmartins
--

COMMENT ON SCHEMA public IS '';


--
-- Name: BotStatus; Type: TYPE; Schema: public; Owner: ajsmartins
--

CREATE TYPE public."BotStatus" AS ENUM (
    'ACTIVE',
    'PAUSED'
);


ALTER TYPE public."BotStatus" OWNER TO ajsmartins;

--
-- Name: MessageRole; Type: TYPE; Schema: public; Owner: ajsmartins
--

CREATE TYPE public."MessageRole" AS ENUM (
    'USER',
    'MODEL'
);


ALTER TYPE public."MessageRole" OWNER TO ajsmartins;

--
-- Name: TemplateCategory; Type: TYPE; Schema: public; Owner: ajsmartins
--

CREATE TYPE public."TemplateCategory" AS ENUM (
    'MARKETING',
    'UTILITY',
    'AUTHENTICATION'
);


ALTER TYPE public."TemplateCategory" OWNER TO ajsmartins;

--
-- Name: TemplateStatus; Type: TYPE; Schema: public; Owner: ajsmartins
--

CREATE TYPE public."TemplateStatus" AS ENUM (
    'DRAFT',
    'PENDING',
    'APPROVED',
    'REJECTED',
    'PAUSED',
    'DISABLED'
);


ALTER TYPE public."TemplateStatus" OWNER TO ajsmartins;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: ajsmartins
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


ALTER TABLE public._prisma_migrations OWNER TO ajsmartins;

--
-- Name: contacts; Type: TABLE; Schema: public; Owner: ajsmartins
--

CREATE TABLE public.contacts (
    id text NOT NULL,
    "waId" text NOT NULL,
    name text,
    tenant_id text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    bot_status public."BotStatus" DEFAULT 'ACTIVE'::public."BotStatus",
    current_product_id text,
    current_step integer DEFAULT 1,
    last_message_at timestamp(3) without time zone,
    last_user_message text,
    main_funnel_executed boolean DEFAULT false,
    profile_pic text,
    status text DEFAULT 'WAITING_GEMINI'::text,
    tags text[] DEFAULT ARRAY[]::text[],
    last_customer_message_at timestamp(3) without time zone,
    "is24hWindowOpen" boolean DEFAULT false NOT NULL
);


ALTER TABLE public.contacts OWNER TO ajsmartins;

--
-- Name: message_templates; Type: TABLE; Schema: public; Owner: ajsmartins
--

CREATE TABLE public.message_templates (
    id text NOT NULL,
    name text NOT NULL,
    language text DEFAULT 'pt_BR'::text NOT NULL,
    category public."TemplateCategory" NOT NULL,
    components jsonb NOT NULL,
    status public."TemplateStatus" DEFAULT 'DRAFT'::public."TemplateStatus" NOT NULL,
    waba_template_id text,
    rejection_reason text,
    tenant_id text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.message_templates OWNER TO ajsmartins;

--
-- Name: messages; Type: TABLE; Schema: public; Owner: ajsmartins
--

CREATE TABLE public.messages (
    id text NOT NULL,
    body text NOT NULL,
    contact_id text NOT NULL,
    "timestamp" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    media_url text,
    mime_type text,
    role public."MessageRole" DEFAULT 'USER'::public."MessageRole" NOT NULL,
    status text,
    type text DEFAULT 'text'::text,
    wamid text,
    is_template boolean DEFAULT false NOT NULL,
    template_name text
);


ALTER TABLE public.messages OWNER TO ajsmartins;

--
-- Name: processed_messages; Type: TABLE; Schema: public; Owner: ajsmartins
--

CREATE TABLE public.processed_messages (
    wamid text NOT NULL,
    "processedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.processed_messages OWNER TO ajsmartins;

--
-- Name: products; Type: TABLE; Schema: public; Owner: ajsmartins
--

CREATE TABLE public.products (
    id text NOT NULL,
    name text NOT NULL,
    description text,
    checkout_url text,
    benefits text[] DEFAULT ARRAY[]::text[],
    keywords text[] DEFAULT ARRAY[]::text[],
    sales_funnel jsonb,
    triggered_funnels jsonb,
    tenant_id text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.products OWNER TO ajsmartins;

--
-- Name: saas_plans; Type: TABLE; Schema: public; Owner: ajsmartins
--

CREATE TABLE public.saas_plans (
    id text NOT NULL,
    name text NOT NULL,
    kiwify_product_id text NOT NULL,
    "durationDays" integer NOT NULL,
    price numeric(65,30),
    active boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    has_automation boolean DEFAULT false NOT NULL,
    max_bots integer DEFAULT 1 NOT NULL
);


ALTER TABLE public.saas_plans OWNER TO ajsmartins;

--
-- Name: tenants; Type: TABLE; Schema: public; Owner: ajsmartins
--

CREATE TABLE public.tenants (
    id text NOT NULL,
    name text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    bot_name text,
    company_name text,
    "geminiPromptTemplate" text,
    gemini_api_key text,
    sales_page_url text,
    internal_name text,
    whatsapp_session_id text,
    "expiresAt" timestamp(3) without time zone,
    "kiwifyId" text,
    "planType" text DEFAULT 'FREE'::text NOT NULL,
    status text DEFAULT 'TRIAL'::text NOT NULL,
    api_key text,
    webhook_url text,
    has_automation boolean DEFAULT false NOT NULL,
    max_bots integer DEFAULT 1 NOT NULL
);


ALTER TABLE public.tenants OWNER TO ajsmartins;

--
-- Name: user_agreements; Type: TABLE; Schema: public; Owner: ajsmartins
--

CREATE TABLE public.user_agreements (
    id text NOT NULL,
    document_type text NOT NULL,
    document_version text NOT NULL,
    ip_address text NOT NULL,
    user_agent text,
    accepted_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    user_id text NOT NULL,
    tenant_id text NOT NULL
);


ALTER TABLE public.user_agreements OWNER TO ajsmartins;

--
-- Name: users; Type: TABLE; Schema: public; Owner: ajsmartins
--

CREATE TABLE public.users (
    id text NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    "passwordHash" text NOT NULL,
    tenant_id text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    fcm_token text,
    "resetPasswordExpires" timestamp(3) without time zone,
    "resetPasswordToken" text
);


ALTER TABLE public.users OWNER TO ajsmartins;

--
-- Name: whatsapp_sessions; Type: TABLE; Schema: public; Owner: ajsmartins
--

CREATE TABLE public.whatsapp_sessions (
    id text NOT NULL,
    phone_number_id text NOT NULL,
    waba_id text NOT NULL,
    access_token text NOT NULL,
    verify_token text,
    name text,
    status text DEFAULT 'CONNECTED'::text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    user_id text
);


ALTER TABLE public.whatsapp_sessions OWNER TO ajsmartins;

--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: ajsmartins
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
86320468-9a6d-42f9-acdf-586aacadc23a	ae6c077cef8b24f6cb01d6f9d127e7959c82a6ac19ee6bc1600072f4db406991	2025-11-06 02:30:01.967912+00	20251106023001_init_migration	\N	\N	2025-11-06 02:30:01.762874+00	1
6d4115fc-4222-49b9-bb59-f367020bd991	ad84246ea3438fd6ef1f700834c888a5132a8ec0fd76a82809580434b5d675e3	2025-11-07 13:22:18.932329+00	20251107132218_final_bot_schema	\N	\N	2025-11-07 13:22:18.3168+00	1
57686cef-f7e9-4f5c-a0e0-9bc162cc2825	af1ecf9548b8fd1b8bd51b5785dd6f835c50644028f7744226ce62b310851871	2025-11-08 03:27:54.297995+00	20251108032754_add_verify_token	\N	\N	2025-11-08 03:27:54.288819+00	1
660fc41a-3252-46d2-a1a2-09665111d84d	eead80fba7ed3bf7ee9243c43a3d2bf68556cef263cee6a65bf8aedb44e80919	2025-11-08 18:14:17.438337+00	20251108181417_add_tags_to_contact	\N	\N	2025-11-08 18:14:17.318526+00	1
261820a3-7913-4f0a-930d-9301e2abb8a9	1e0f676f3651ba7b0c5ca2bfa11532fa035c18f9a435e0747fd3dcbb7422b3c4	2025-11-25 00:46:18.186649+00	20251125004617_add_cascade_delete_contact	\N	\N	2025-11-25 00:46:17.965781+00	1
e514e8c9-87ca-44ff-aea4-d313cc0829fe	22a908a3c76240dec85ac380d74420b3bf4131c7c77d4d791df317cdc9382594	2025-12-03 03:38:25.511985+00	20251203033824_add_wamid_to_message	\N	\N	2025-12-03 03:38:24.869287+00	1
e37c8a7c-939c-421f-bae7-e27a7a92215c	156ae9212b0e7bba281ef1893136f96df9e99a809c48e630b8c2256db359d0c3	2025-12-28 13:30:08.247175+00	20251228035029_add_fcm_token	\N	\N	2025-12-28 13:30:08.233894+00	1
623a2deb-8c7c-4eab-94b0-4a5a0429f5fc	b10a98058d59517cff15425d9f1e7a45a85dafeb9336b5754b34c5c4391b12bb	2026-01-15 01:57:43.304785+00	20260108020523_add_whatsapp_sessions	\N	\N	2026-01-15 01:57:43.223208+00	1
4f6bb98f-72fd-4c4e-8ba5-fd4d6823f327	fea266edba40975048614de6226598f703d4d84ce9c981e072f4c251e3036232	2026-01-22 18:44:18.60087+00	20260116172005_add_subscription_fields	\N	\N	2026-01-22 18:44:18.587834+00	1
2e9a303f-4886-45e7-a0be-0c61d2f2dd8c	45b1efe99c8face5921a217e553a06684fe04a8d02b342caee77c45d5ea0aea9	2026-01-24 01:44:12.245079+00	20260122184144_add_templates_and_24h_window	\N	\N	2026-01-24 01:44:12.149124+00	1
a52bb27e-1e9c-4260-b858-9e63c9736f7f	efecbd392e280bd4a0930f894dd814d154c30a5dc25ee40b739340a3147967b4	2026-01-24 01:44:12.256233+00	20260124002458_add_campo_is24h_window_open	\N	\N	2026-01-24 01:44:12.247831+00	1
a2c1c46b-c50c-40aa-bdf2-7026596161ae	fc9de48f1e5edb777503774be56395a78c2f3239a12912d24e70e9a2c8aecb51	2026-01-28 00:46:07.745923+00	20260126024758_add_create_saas_plans	\N	\N	2026-01-28 00:46:07.660581+00	1
aa70f66a-67bd-4a0b-9846-65510b8bb004	21b8285ac21921a7bd5de3de458f74f9111565787d0f9cb72b92cab59dda6135	2026-02-17 01:07:09.056128+00	20260216175102_add_reser_password	\N	\N	2026-02-17 01:07:09.044978+00	1
46823432-b75e-4f03-a619-d62edfa80472	4346988764f09e74b673f54f99bdf36d1403c56f77979de7b6ae910f7e25bb74	2026-02-20 02:53:25.011574+00	20260218030428_add_campos_para_n8n	\N	\N	2026-02-20 02:53:24.997168+00	1
c4305433-3922-4322-8e26-2564f9c4431e	efa9a89029e127de10ed3ca9ebace146c44880dd5ac23d8120af47fe1b912fe9	2026-02-20 02:53:25.01954+00	20260219192431_add_max_bots_and_has_automation	\N	\N	2026-02-20 02:53:25.012267+00	1
fd30fb87-af9d-4257-9a09-ebdf3a200a12	5ad93403a64fccdaf1fea8eb217e86d94c92dc392233168682b94a75ebd445ac	2026-03-21 02:02:58.955233+00	20260321003735_add_campo_user_id_whatsapp_session	\N	\N	2026-03-21 02:02:58.94267+00	1
bad56657-598c-42f8-bd38-9d7f9d396a99	9afcd7264207290e173d2a195766b45e91112bad08c11869641381bf6e15c502	2026-03-27 11:51:38.8925+00	20260327011202_add_user_agreements	\N	\N	2026-03-27 11:51:38.850991+00	1
\.


--
-- Data for Name: contacts; Type: TABLE DATA; Schema: public; Owner: ajsmartins
--

COPY public.contacts (id, "waId", name, tenant_id, "createdAt", "updatedAt", bot_status, current_product_id, current_step, last_message_at, last_user_message, main_funnel_executed, profile_pic, status, tags, last_customer_message_at, "is24hWindowOpen") FROM stdin;
e9312b17-7de7-469a-90f7-a078baaeeffd	553799323172	josegerado	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-03 15:57:54.716	2025-12-03 16:00:29.349	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-03 15:59:46.763	Boa tarde	t	\N	WAITING_GEMINI	{}	\N	f
691d8647-303a-4460-b261-1134f4b02e5b	5521990483144	Ronaldo Reis	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-05 16:05:24.782	2025-12-05 16:22:06.929	PAUSED	\N	1	2025-12-05 16:05:29.95	Opa	f	\N	WAITING_GEMINI	{}	\N	f
dddddb05-1f22-4d12-979f-fc6de57a5a28	5511945358050	enoque	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-05 14:49:53.219	2025-12-05 16:56:23.933	PAUSED	\N	1	2025-12-05 16:56:23.931	[audio]	f	\N	WAITING_GEMINI	{}	\N	f
c38aeb5c-d99a-422c-89d9-3b18ef290035	555182246604	Paulo	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-03 17:09:42.12	2025-12-03 17:49:34.81	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-03 17:12:50.994	[audio]	t	\N	WAITING_GEMINI	{}	\N	f
892a2b5a-73db-42e9-808f-e173cb529183	5512981662364	Guilherme Alves	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-04 00:32:07.154	2025-12-04 00:33:14.603	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-04 00:32:07.215	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	t	\N	WAITING_GEMINI	{}	\N	f
d8604e51-2964-4f12-ae0b-ec206a5a522b	5511947549457	Marcos	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-03 23:22:50.944	2025-12-04 00:35:41.404	PAUSED	\N	1	2025-12-04 00:35:41.402	[audio]	f	\N	WAITING_GEMINI	{}	\N	f
de7c8eb6-66db-4792-be5b-e3be515219da	5521967334202	Natan Dl	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-03 17:00:44.617	2025-12-03 20:03:46.515	PAUSED	\N	1	2025-12-03 20:03:46.513	[audio]	f	\N	WAITING_GEMINI	{}	\N	f
cdac593d-013a-4ad0-85c0-cae0da5dcd45	557391044963	Leoni	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-03 21:23:51.475	2025-12-03 21:28:22.646	PAUSED	\N	1	2025-12-03 21:23:51.496	Oi	f	\N	WAITING_GEMINI	{}	\N	f
05188c44-54ca-4051-a613-793bd3352042	556191157794	DAVID	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-03 18:30:17.403	2025-12-03 21:32:34.46	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-03 18:30:20.851	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	t	\N	WAITING_GEMINI	{}	\N	f
d9ca3dd5-5478-4cb8-887e-75572c05f3c7	559291155949	Francisco	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-06 08:21:28.435	2025-12-06 10:16:04.831	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	5	2025-12-06 10:16:04.83	Mas.eu.nao.\nTenho.cartao\nNei.pix	t	\N	WAITING_GEMINI	{}	\N	f
48e82c4d-4616-4f3f-a858-42c02e993def	5511996678865	Duruduu_	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-07 06:15:27.643	2025-12-07 13:41:07.369	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-07 06:15:50.44	tem video??	t	\N	WAITING_GEMINI	{}	\N	f
772b5ae4-0de8-4dcb-8a75-0d6328bccb23	555197103658	jr7117799	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-07 00:51:41.33	2025-12-07 11:31:12.945	PAUSED	\N	1	2025-12-07 11:31:12.944	Oi	f	\N	WAITING_GEMINI	{}	\N	f
4add1398-46ef-4b37-9440-571569fdfaf7	558596636242	Luciano🫠	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-06 18:35:45.258	2025-12-06 18:59:02.842	PAUSED	\N	1	2025-12-06 18:35:46.371	[audio]	f	\N	WAITING_GEMINI	{}	\N	f
4ea18138-664b-4692-aad5-b1e98aa28081	556481130461	556481130461	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-07 00:25:06.856	2025-12-07 00:34:39.521	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-07 00:34:39.52	[audio]	t	\N	WAITING_GEMINI	{}	\N	f
ccd7b2a5-02df-459f-a15d-7d11d2261247	556191075412	Vanderley.maria helena	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-06 04:05:25.473	2025-12-06 10:15:02.875	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	5	2025-12-06 04:51:42.442	Pode	t	\N	WAITING_GEMINI	{}	\N	f
32207577-033e-42c8-aef5-1685384701c3	556193761956	Luis Bernardo	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-06 15:07:33.051	2025-12-06 16:29:14.224	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-06 16:29:14.223	ok	t	\N	WAITING_GEMINI	{}	\N	f
7c2ebf93-a501-446d-8d6b-dbd18d28b549	558781370864	Genival.guilher.medasilva	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-06 08:16:22.695	2025-12-06 15:11:31.318	PAUSED	\N	1	2025-12-06 15:11:31.317	[audio]	f	\N	WAITING_GEMINI	{}	\N	f
3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	555591245622	Altmiro	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-06 19:51:06.668	2025-12-07 19:10:06.168	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-07 19:10:06.167	Isto todos mando	t	\N	WAITING_GEMINI	{}	\N	f
f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	558888936165	Nilto	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-07 13:50:59.236	2025-12-07 17:21:44.739	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-07 17:21:44.738	[audio]	t	\N	WAITING_GEMINI	{}	\N	f
cd902520-e181-474a-8668-42c4f417a021	558798108264	Francisco	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-07 18:39:55.237	2025-12-07 19:18:18.379	PAUSED	\N	1	2025-12-07 18:39:55.245	Olhe se o pagamento é na entrega não passou a Ávila tenha cuidado	f	\N	WAITING_GEMINI	{}	\N	f
5cc0348c-8e52-4824-b543-2188ec6ea35e	557186650760	Messias	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-07 18:26:59.435	2025-12-07 18:40:44.602	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	4	2025-12-07 18:40:44.601	[audio]	t	\N	WAITING_GEMINI	{}	\N	f
037dff0e-2a79-4904-864f-ccdb00782e87	5511944402801	Alpha	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-07 14:25:07.944	2025-12-07 15:22:51.133	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	5	2025-12-07 15:22:51.132	Quais os valores e como funciona a entrega	t	\N	WAITING_GEMINI	{}	\N	f
7911f2d9-b11b-4965-adc6-6dd58ae64cbc	553195390554	Itacir DE ALMEIDA NUNES	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-07 13:15:14.52	2025-12-07 18:51:39.881	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-07 13:15:14.532	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	t	\N	WAITING_GEMINI	{}	\N	f
8df41abe-89ee-4619-92a4-e7315a3a9ba0	558173069517	aldair	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-11 05:14:01.477	2025-12-11 18:40:03.336	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	5	2025-12-11 18:40:03.335	Paga na entrega	t	\N	WAITING_GEMINI	{}	\N	f
b8aa80a3-ccf1-48f6-9ac5-2518a45d615d	558287832649	Leafar 😎	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-09 15:28:29.647	2025-12-09 17:11:23.616	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-09 15:28:29.656	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	t	\N	WAITING_GEMINI	{}	\N	f
892b4a3c-ddbe-4203-8fca-449d4d552983	5511916746565	At Work	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-08 03:04:21.458	2025-12-08 13:16:57.778	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-08 13:16:57.777	Não	t	\N	WAITING_GEMINI	{}	\N	f
fb09b918-80dd-4acf-9410-506d66127311	558588262659	priscilapresley41	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-03 00:49:22.58	2026-03-13 01:00:15.044	PAUSED	\N	1	2025-12-03 00:50:50.135	[audio]	f	\N	WAITING_GEMINI	{}	\N	f
0a98db52-8064-427c-a905-768551b23599	556293887611	Amarildo	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-02 22:08:58.267	2026-03-13 01:00:23.865	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-03 00:36:22.762	[audio]	t	\N	WAITING_GEMINI	{}	\N	f
6c2666ac-0282-4eb7-9f2b-691cd4b6c96e	558586752379	Ary	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-02 23:44:50.124	2026-03-13 01:00:32.515	PAUSED	\N	1	2025-12-02 23:44:54.193	[audio]	f	\N	WAITING_GEMINI	{}	\N	f
4e225d4c-0221-4a28-a461-8bcdaabad5e4	5511966850134	Jesus Amorim	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-08 01:55:52.172	2026-03-20 02:06:52.599	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-21 09:21:19.632	[video]	t	\N	WAITING_GEMINI	{Re-marketing}	\N	f
627dd90b-7131-4094-b198-340d315b86e1	5512981129378	Elenildo Pereira Almeida	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-11 08:54:01.54	2025-12-11 10:24:36.06	PAUSED	\N	1	2025-12-11 08:54:01.613	Bom dia	f	\N	WAITING_GEMINI	{}	\N	f
20a75a6b-1dfb-4218-afee-80312bfd1307	553198984579	joaopedrosilvagamapedrao	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-09 00:08:41.202	2025-12-09 12:06:18.155	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-09 00:08:41.214	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	t	\N	WAITING_GEMINI	{}	\N	f
00f430a6-e864-45cf-8b9f-474a6e7f41d0	556292344640	Correia	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-08 22:01:08.517	2025-12-09 12:07:50.059	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-08 22:01:08.527	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	t	\N	WAITING_GEMINI	{}	\N	f
238c83b4-1da0-4cc6-9584-e49cb44db7cd	553183965918	Armando	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-08 17:09:28.641	2025-12-09 12:13:01.992	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	4	2025-12-08 18:21:41.753	Quanto custa esse procedimento	t	\N	WAITING_GEMINI	{}	\N	f
46b684ea-f736-45e0-8554-9ccb26ac6e05	5519994993180	Jonel Augustin	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-09 15:53:44.561	2025-12-09 17:34:18.081	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-09 17:34:18.08	[audio]	t	\N	WAITING_GEMINI	{}	\N	f
88a40228-434f-4027-94f0-c0f4328c4e43	559882274432	😍	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-11 10:14:22.135	2025-12-11 10:56:29.4	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	5	2025-12-11 10:14:22.149	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	t	\N	WAITING_GEMINI	{}	\N	f
f6b8ac95-1bdb-476d-ac67-eabdfbb3de6f	558491665003	Elber Duarte	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-11 01:37:11.215	2025-12-11 01:38:43.617	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	5	2025-12-11 01:37:11.224	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	t	\N	WAITING_GEMINI	{}	\N	f
c7f66ef7-661c-485b-9a3d-84cbb369dab3	555499925179	Luciano	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-10 20:33:23.488	2025-12-10 20:35:28.251	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-10 20:34:24.143	Sim	t	\N	WAITING_GEMINI	{}	\N	f
5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	559391117646	francenildosilvacosta56@g	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-12 10:16:55.132	2025-12-30 04:18:12.834	ACTIVE	4fdd4dd2-0fe8-41e0-82da-28d85b285862	5	2025-12-12 11:57:29.915	É comprimidos é	t	\N	WAITING_GEMINI	{}	\N	f
7caa0834-f8b1-4d7e-b96f-a8139d03b49f	559186165257	luiz Augusto	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-13 00:50:36.329	2026-03-20 02:07:09.769	PAUSED	\N	1	2025-12-13 01:19:05.403	[audio]	f	\N	WAITING_GEMINI	{Frio}	\N	f
2d31e251-75da-4bec-95f1-2cde37fa9293	553298312840	Junior	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-12 11:27:02.268	2026-03-20 02:07:19.122	ACTIVE	4fdd4dd2-0fe8-41e0-82da-28d85b285862	5	2025-12-12 13:54:29.699	Isso	t	\N	WAITING_GEMINI	{Morno}	\N	f
8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	5511980584121	José.Roderto	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-02 22:53:29.272	2026-03-13 00:59:39.132	PAUSED	4fdd4dd2-0fe8-41e0-82da-28d85b285862	3	2025-12-06 18:59:05.462	[audio]	t	\N	WAITING_GEMINI	{}	\N	f
e783acd3-892b-4032-bafd-b0d0807ece93	5517991093927	Alex Soares	6580b59e-425a-4a9e-86aa-56107da01a0d	2026-03-21 23:40:08.19	2026-03-24 00:12:03.554	PAUSED	\N	1	2026-03-24 00:12:03.553	Oi	f	\N	WAITING_GEMINI	{}	2026-03-24 00:12:03.526	t
3a6845f9-fc36-434c-ad00-c1cc98bb4b18	5517991093927	Alex	655be532-3bea-4bfa-8e7d-336980de5dd8	2026-03-17 01:44:00.464	2026-03-17 01:44:39.179	PAUSED	\N	1	2026-03-17 01:44:00.463	\N	f	\N	WAITING_GEMINI	{}	\N	f
112311a3-71f1-451f-9410-aa09cf687f04	5517991093927	Alex Soares	39ae1a0d-98ca-4874-b136-01b4e72c3e31	2026-03-30 01:39:17.906	2026-04-01 09:54:30.531	PAUSED	\N	1	2026-03-30 01:39:17.915	Oi, tudo bem ?	f	\N	WAITING_GEMINI	{}	2026-03-30 01:39:17.905	f
bcf3ee50-8ce3-4e1b-a72e-522ed55167eb	5517996566056	AB	626d8052-7956-496b-b87b-c1fbbc1c0b00	2026-02-07 23:44:43.541	2026-03-26 22:45:49.642	ACTIVE	\N	1	2026-02-07 23:54:21.205	👍🏻	f	\N	WAITING_GEMINI	{}	2026-02-07 23:54:21.202	f
\.


--
-- Data for Name: message_templates; Type: TABLE DATA; Schema: public; Owner: ajsmartins
--

COPY public.message_templates (id, name, language, category, components, status, waba_template_id, rejection_reason, tenant_id, "createdAt", "updatedAt") FROM stdin;
fe266520-27d3-4433-adce-a7b998db32c0	pesquisa_satisfacao_padrao	pt_BR	UTILITY	[{"text": "Pesquisa de Satisfação do Cliente", "type": "HEADER", "format": "TEXT"}, {"text": "Olá {{1}}, tudo bem? Aqui é da equipe de atendimento. Passando rapidinho para saber como foi a sua última experiência com a gente! Ficou alguma dúvida ou precisa de mais alguma ajuda? É só responder essa mensagem. 😊", "type": "BODY", "example": {"body_text": [["Exemplo"]]}}]	APPROVED	1268818627907915	\N	39ae1a0d-98ca-4874-b136-01b4e72c3e31	2026-03-25 17:59:14.862	2026-03-25 18:35:15.856
dac178ee-efea-448e-a35e-afbc08b520e2	reativacao_novidades_v1	pt_BR	UTILITY	[{"text": "Novidades", "type": "HEADER", "format": "TEXT"}, {"text": "Olá {{1}}! Como você está? Passando para avisar que liberamos novidades e alguns horários exclusivos para você nesta semana. Quer conferir? Basta responder com \\"Sim\\" e eu te passo todos os detalhes! 🚀", "type": "BODY", "example": {"body_text": [["Exemplo"]]}}, {"type": "BUTTONS", "buttons": [{"text": "Sim, quero ver!", "type": "QUICK_REPLY"}, {"text": "Agora não, obrigado", "type": "QUICK_REPLY"}]}]	DRAFT	\N	\N	6580b59e-425a-4a9e-86aa-56107da01a0d	2026-03-25 18:42:44.926	2026-03-25 18:42:44.926
3afff97e-4f9d-4fff-9cbd-34970a61f782	lembrete_99	pt_BR	UTILITY	[{"text": "Lembrete de Consulta Clinica Sorriso", "type": "HEADER", "format": "TEXT"}, {"text": "\\nOlá {{1}}, passamos para lembrar da sua consulta amanhã, dia {{2}}, às {{3}}. Confirma a sua presença?", "type": "BODY", "example": {"body_text": [["Exemplo", "Exemplo", "Exemplo"]]}}, {"type": "BUTTONS", "buttons": [{"text": "Confirmar", "type": "QUICK_REPLY"}, {"text": "Cancelar", "type": "QUICK_REPLY"}]}]	APPROVED	974909208766128	\N	39ae1a0d-98ca-4874-b136-01b4e72c3e31	2026-03-25 17:24:24.898	2026-03-25 17:27:26.312
933f306d-4ed8-4fc5-ba3a-a5dda7efafdc	lembrete_clinica10	pt_BR	UTILITY	[{"text": "Lembrete de Consulta Clinica Sorriso", "type": "HEADER", "format": "TEXT"}, {"text": "Olá {{1}}, passamos para lembrar da sua consulta amanhã, dia {{2}}, às {{3}}. Confirma a sua presença?", "type": "BODY", "example": {"body_text": [["Exemplo", "Exemplo", "Exemplo"]]}}, {"type": "BUTTONS", "buttons": [{"text": "Confirmar", "type": "QUICK_REPLY"}, {"text": "Cancelar", "type": "QUICK_REPLY"}]}]	APPROVED	1406691444112769	\N	626d8052-7956-496b-b87b-c1fbbc1c0b00	2026-03-12 11:46:56.259	2026-03-12 11:47:31.012
2dc68372-9cc8-48fd-9360-4b9edc7ff0f9	reativacao_novidades_v1	pt_BR	MARKETING	[{"text": "Novidades", "type": "HEADER", "format": "TEXT"}, {"text": "Olá {{1}}! Como você está? Passando para avisar que liberamos novidades e alguns horários exclusivos para você nesta semana. Quer conferir? Basta responder com \\"Sim\\" e eu te passo todos os detalhes! 🚀", "type": "BODY", "example": {"body_text": [["Exemplo"]]}}, {"type": "BUTTONS", "buttons": [{"text": "Sim, quero ver!", "type": "QUICK_REPLY"}, {"text": "Agora não, obrigado", "type": "QUICK_REPLY"}]}]	APPROVED	1229018242608337	\N	39ae1a0d-98ca-4874-b136-01b4e72c3e31	2026-03-25 19:05:20.597	2026-03-26 00:08:41.668
c40548e4-fe9b-4e8b-9b13-7002cb77dbb6	reativacao_novidades_v2	pt_BR	MARKETING	[{"text": "Novidades", "type": "HEADER", "format": "TEXT"}, {"text": "Olá {{1}}! Como você está? Passando para avisar que liberamos novidades e alguns horários exclusivos para você nesta semana. Quer conferir? Basta responder com \\"Sim\\" e eu te passo todos os detalhes! 🚀", "type": "BODY", "example": {"body_text": [["Exemplo"]]}}, {"type": "BUTTONS", "buttons": [{"text": "Sim, quero ver!", "type": "QUICK_REPLY"}, {"text": "Agora não, obrigado", "type": "QUICK_REPLY"}]}]	APPROVED	2154528425364185	\N	6580b59e-425a-4a9e-86aa-56107da01a0d	2026-03-25 18:57:10.075	2026-03-25 19:00:50.267
762b1a5e-10b6-4f8e-aaf9-e877c22c5c16	lembrete_clinica77	pt_BR	UTILITY	[{"text": "Lembrete de Consulta Clinica Sorriso", "type": "HEADER", "format": "TEXT"}, {"text": "\\nOlá {{1}}, passamos para lembrar da sua consulta amanhã, dia {{2}}, às {{3}}. Confirma a sua presença?", "type": "BODY", "example": {"body_text": [["Exemplo", "Exemplo", "Exemplo"]]}}, {"type": "BUTTONS", "buttons": [{"text": "Confirmar", "type": "QUICK_REPLY"}, {"text": "Cancelar", "type": "QUICK_REPLY"}]}]	PENDING	789300990902926	\N	626d8052-7956-496b-b87b-c1fbbc1c0b00	2026-03-24 00:27:24.36	2026-03-24 17:14:36.829
8ce126de-b6a2-4ed6-b16d-71d2badfb7d3	lembrete_clinica_sorriso_v06	pt_BR	UTILITY	[{"text": "Lembrete de consulta clinica Sorriso", "type": "HEADER", "format": "TEXT"}, {"text": "Olá {{1}}, passamos para lembrar da sua consulta amanhã, dia {{2}}, às {{3}}. Confirma a sua presença?", "type": "BODY", "example": {"body_text": [["Exemplo", "Exemplo", "Exemplo"]]}}, {"type": "BUTTONS", "buttons": [{"text": "Confirmar", "type": "QUICK_REPLY"}, {"text": "Cancelar", "type": "QUICK_REPLY"}]}]	APPROVED	2443459792784369	\N	39ae1a0d-98ca-4874-b136-01b4e72c3e31	2026-03-27 19:03:17.201	2026-03-27 19:11:03.878
\.


--
-- Data for Name: messages; Type: TABLE DATA; Schema: public; Owner: ajsmartins
--

COPY public.messages (id, body, contact_id, "timestamp", media_url, mime_type, role, status, type, wamid, is_template, template_name) FROM stdin;
5a862ddf-9c46-4eb6-9371-9ba0e2ea2aae	[Áudio]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:54:32.554	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
7e79cd3a-0488-4a4a-85a0-8c0cd6652111	audio-1764784726999.webm	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 17:58:54.794	https://portfolioalex.com.br/boot-vendas/42f4ec36-7f78-4bf7-a16d-469f7009fa60-audio-1764784726999.webm	audio/webm	MODEL	sent	audio	\N	f	\N
f9b311fc-21fb-4e8e-912e-d5d081e8a2cc	Oi	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 14:51:23.588	\N	\N	USER	read	text	wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDNTdGNTM4QjIzQzA3NkVDQkRFRDI4NzczMDRGOERGAA==	f	\N
a4ae0c04-fa7a-4a2f-a0a7-ec0a60b30756	Ok	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 14:51:26.141	\N	\N	USER	read	text	wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDREZBRkZCQzA3MzUwODExNzVBRUI4REFFRTA4M0VGAA==	f	\N
98b12e32-2c89-4686-83aa-a86fc7e460e2	Boa tarde	e9312b17-7de7-469a-90f7-a078baaeeffd	2025-12-03 15:59:46.76	\N	\N	USER	read	text	wamid.HBgMNTUzNzk5MzIzMTcyFQIAEhggQUNEN0ZEQzlDRjkwRTFFQUQyQzc3OTQ5QkVFNkNCRkQA	f	\N
38991427-c73a-4811-af5b-d44eb16c0e53	audio-1764784770134.webm	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 17:59:37.216	https://portfolioalex.com.br/boot-vendas/412f52b5-de55-4048-97df-926630b94c17-audio-1764784770134.webm	audio/webm	MODEL	sent	audio	\N	f	\N
0fe7f575-0d38-44ba-9421-d2f29c1e3217	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n 👉 É a ejaculação precoce, quando você goza rápido demais?\n 👉 Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?\n	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 17:59:41.18	\N	\N	MODEL	sent	text	\N	f	\N
cf915b60-d144-448d-995f-20a7fcda7128	[audio recebido]	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 19:58:35.354	https://portfolioalex.com.br/boot-vendas/4a1f8a51-fb83-499b-8378-cdcd3dd22cd7-de7c8eb6-66db-4792-be5b-e3be515219da-1764791912401-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDRkVCNjMyQTdDOEUyOEQ4MkVCMTM1QUY1RjY5ODRCAA==	f	\N
34283841-9c74-43aa-aff8-cc02de3bcebf	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n 👉 É a ejaculação precoce, quando você goza rápido demais?\n 👉 Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?	cdac593d-013a-4ad0-85c0-cae0da5dcd45	2025-12-03 21:30:44.819	\N	\N	MODEL	sent	text	\N	f	\N
81e4774b-4ace-4891-b67b-600641a52529	Olá! Que bom ter você por aqui vou te explicar tudo sobre o Martelo V8.	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:53:40.173	\N	\N	MODEL	sent	text	\N	f	\N
96fd5ff1-a46b-46ba-ac67-33d01604223d	[Áudio]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:53:48.573	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
35c1e27f-cae9-4588-b94d-f2ab5b6119cf	Olá! Que bom ter você por aqui vou te explicar tudo sobre o Martelo V8.	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:53:59.032	\N	\N	MODEL	sent	text	\N	f	\N
a232e89a-abcb-4568-a570-b7909ecdd13c	[Áudio]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:54:06.611	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
902570f0-9387-4c27-8314-80b2203ddb5b	Olá! Que bom ter você por aqui vou te explicar tudo sobre o Martelo V8.	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:54:44.473	\N	\N	MODEL	sent	text	\N	f	\N
133dc5ac-2c40-441d-98be-40bdbd07744a	[Áudio]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:54:51.266	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
c30bd75a-33a2-46b7-bf16-c475e30a11e1	[Áudio]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:54:51.54	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
7219c5a3-da69-437f-a54e-81b2201a78cb	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:54:54.354	\N	\N	MODEL	sent	text	\N	f	\N
76bd8899-ed0f-4dde-bf2e-d7a94f2ed351	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:55:13.303	\N	\N	MODEL	sent	text	\N	f	\N
e051d3a7-8818-49bf-895e-79cdf5be0d1c	[Áudio]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:55:35.431	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
46fdafbe-13de-4779-8519-9f2e4136f348	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:55:57.266	\N	\N	MODEL	sent	text	\N	f	\N
38b12970-895f-4c75-a1dd-795cb4a1e8e9	Ãudio do WhatsApp de 2025-12-02 Ã (s) 20.01.08_9e3d84c2.opus	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 23:02:06.792	https://portfolioalex.com.br/boot-vendas/c87e3c68-412d-41ab-b994-8b645cc355a2-Ãudio_do_WhatsApp_de_2025-12-02_Ã_(s)_20.01.08_9e3d84c2.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
c0186939-6733-48e1-94b3-1be71c3f7c10	audio.opus	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 23:03:11.15	https://portfolioalex.com.br/boot-vendas/f5cd7640-ab2e-4e38-8dc9-21b6438c4bb4-audio.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
f00e0acc-3a79-4522-8e4b-3fefb5fc43e2	depoimento.opus	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 23:13:16.236	https://portfolioalex.com.br/boot-vendas/e2487275-a17c-40f7-adf3-a30780f0a28f-depoimento.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
03b8d1a0-4587-4d88-80b2-c311452094b6	Ãudio 05.opus	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 23:14:13.822	https://portfolioalex.com.br/boot-vendas/307811aa-0945-46bd-878c-c573ab8db73d-Ãudio_05.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
1d76a151-1330-4417-92b3-99e602824fac	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:53:29.295	\N	\N	USER	read	text	\N	f	\N
01a1ad83-aa01-4d4f-a7da-a608359539d3	audio-1764791934663.webm	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 19:59:01.922	https://portfolioalex.com.br/boot-vendas/86643510-52cd-4335-a75c-8b5bb6509a92-audio-1764791934663.webm	audio/webm	MODEL	sent	audio	\N	f	\N
1519f487-da8b-4e6f-bdf5-4653a3132c69	video ok 01.mp4	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 19:59:20.493	https://portfolioalex.com.br/boot-vendas/e51de82b-2a77-4f8e-b973-d0465278fbb8-video_ok_01.mp4	video/mp4	MODEL	sent	video	\N	f	\N
8da0f42c-1c3b-4949-9688-70cf682d29f5	Foto	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 14:52:41.636	\N	\N	USER	read	text	wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDMzZCMERFMEJCMTQ4OEVEOUQ2RURBRTNEQ0FCQTM3AA==	f	\N
e069b3ba-272a-427d-a1c0-ac56220c802f	audio-1764773631090.webm	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 14:53:58.473	https://portfolioalex.com.br/boot-vendas/3edf573c-a15b-4cb1-b485-b417899c0f73-audio-1764773631090.webm	audio/webm	MODEL	sent	audio	\N	f	\N
2c0da566-dc4c-43a5-b04d-aeb3516568b5	Oi	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 14:55:09.817	\N	\N	USER	read	text	wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDRUJBNzVEMTg4QzVGRjA4NzVCMzg0NjFBNjFFRkMzAA==	f	\N
7ac294cd-9dc6-48f2-bfce-67d0db544de1	audio-1764773818280.webm	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 14:57:05.97	https://portfolioalex.com.br/boot-vendas/7423ac91-0ba3-4d15-988b-aa53ae0060c6-audio-1764773818280.webm	audio/webm	MODEL	sent	audio	\N	f	\N
727aa256-a83b-4c5c-a488-bd983e84bc45	audio-1764777927690.webm	e9312b17-7de7-469a-90f7-a078baaeeffd	2025-12-03 16:05:34.111	https://portfolioalex.com.br/boot-vendas/2f5e8392-c1ff-4f6b-8008-0d4e1277aeca-audio-1764777927690.webm	audio/webm	MODEL	sent	audio	\N	f	\N
015b9a12-5881-409d-8c7b-7ba390ed4dd7	audio-1764777979300.webm	e9312b17-7de7-469a-90f7-a078baaeeffd	2025-12-03 16:06:25.621	https://portfolioalex.com.br/boot-vendas/72af762c-5b11-4686-8f95-9193fba2da7e-audio-1764777979300.webm	audio/webm	MODEL	sent	audio	\N	f	\N
949dcbf6-ef57-407a-b0ab-fd02cdc704d6	audio-1764785428656.webm	e9312b17-7de7-469a-90f7-a078baaeeffd	2025-12-03 18:10:36.344	https://portfolioalex.com.br/boot-vendas/c4c4d3d7-97e7-4c58-bb86-b1cd518b33ed-audio-1764785428656.webm	audio/webm	MODEL	sent	audio	\N	f	\N
d4aab368-a5c6-44bf-a994-f9788bd4ed8d	audio-1764785501209.webm	e9312b17-7de7-469a-90f7-a078baaeeffd	2025-12-03 18:11:49.054	https://portfolioalex.com.br/boot-vendas/edc65a2a-7ef8-4aa1-9a70-f1cf54a4b8d4-audio-1764785501209.webm	audio/webm	MODEL	sent	audio	\N	f	\N
803f2c62-45a9-4d0d-b0cc-9ff145f4e641	Foto	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 19:59:26.981	\N	\N	USER	read	text	wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDN0E5RTc1MDNGQTgwNjlGNDE5MDVFQUI3NURGRDhEAA==	f	\N
184d1e16-d3e4-484a-9510-e306cadbccd3	[audio recebido]	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 20:00:04.12	https://portfolioalex.com.br/boot-vendas/6c191582-d8f0-4f26-81ad-1851e467a088-de7c8eb6-66db-4792-be5b-e3be515219da-1764792001207-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDRkIzOTYwREEzMjUxQTY2RDMzMzVDQzU5NEY0MUE0AA==	f	\N
8a291031-be27-404c-bb33-dff3265af1e5	audio-1764792148490.webm	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 20:02:35.055	https://portfolioalex.com.br/boot-vendas/109e53d1-8ed1-45cf-9dcd-c1ea2dbda894-audio-1764792148490.webm	audio/webm	MODEL	sent	audio	\N	f	\N
4f69cf95-edbb-49f4-803b-047729201b47	audio-1764797538716.webm	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 21:32:24.003	https://portfolioalex.com.br/boot-vendas/47ddf73f-7743-4f3a-8296-9ece6669cc8b-audio-1764797538716.webm	audio/webm	MODEL	sent	audio	\N	f	\N
0311a165-3897-48e5-9ed0-9a76a2f2fb1c	audio-1764797608323.webm	05188c44-54ca-4051-a613-793bd3352042	2025-12-03 21:33:34.957	https://portfolioalex.com.br/boot-vendas/86289629-ce85-49d6-ae58-356e6f227c45-audio-1764797608323.webm	audio/webm	MODEL	sent	audio	\N	f	\N
5e88e0a1-1429-476a-9352-e91d201939c1	Olá! Que bom ter você por aqui vou te explicar tudo sobre o Martelo V8.	0a98db52-8064-427c-a905-768551b23599	2025-12-02 22:09:09.209	\N	\N	MODEL	sent	text	\N	f	\N
a9652065-a01f-4c2c-9098-a8c205d8c1ea	[Áudio]	0a98db52-8064-427c-a905-768551b23599	2025-12-02 22:09:21.963	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
17ed4479-3316-47cc-a03f-db3991f330fe	[Áudio]	0a98db52-8064-427c-a905-768551b23599	2025-12-02 22:10:05.656	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
50185cfd-6c65-4904-af70-27b6d3b6ac91	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	0a98db52-8064-427c-a905-768551b23599	2025-12-02 22:10:27.471	\N	\N	MODEL	sent	text	\N	f	\N
68e6aaa4-2413-4db9-8676-17dd86fc061d	Entendi\n	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:58:18.707	\N	\N	MODEL	sent	text	\N	f	\N
2ccc7453-9ed8-4764-a1a0-67f94dbd6aeb	Vou mandar um audio explicando certinho pro SR como ele funciona 	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:58:46.914	\N	\N	MODEL	sent	text	\N	f	\N
7b1f08be-c6a5-4dd7-8eeb-e414255f5182	audio3.opus	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 23:05:34.176	https://portfolioalex.com.br/boot-vendas/f0516b40-316c-458d-a405-4f030e2b53c1-audio3.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
eb55f00a-1078-4b89-89b6-c598edf31db8	WhatsApp Video 2025-07-22 at 12.48.12.mp4	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 23:06:57.379	https://portfolioalex.com.br/boot-vendas/afbed6e7-7379-4587-b502-bef378b4a486-WhatsApp_Video_2025-07-22_at_12.48.12.mp4	video/mp4	MODEL	sent	video	\N	f	\N
601d0305-1db7-45ae-bca7-585e5d1fd1d4	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	0a98db52-8064-427c-a905-768551b23599	2025-12-02 22:08:58.402	\N	\N	USER	read	text	\N	f	\N
3101e3ba-aec1-4437-8c24-36822002b7fb	Foto	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:58:29.446	\N	\N	USER	read	text	\N	f	\N
fbdbcb44-28b6-4bf8-84cf-8cf3c7afae3e	[audio recebido]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:58:58.341	https://portfolioalex.com.br/boot-vendas/d58ea085-4c99-4b5e-b617-71dfc26fbec1-8eab1ee3-4ee6-4005-820e-f5ba9c0252bb-1764716335414-received.ogg	audio/ogg	USER	read	audio	\N	f	\N
31fa1de8-1a24-4bc4-9826-fb73afa1ae95	Oi	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:59:48.633	\N	\N	USER	read	text	\N	f	\N
9bd6afc9-8f14-4bfc-8348-e3d07f201f10	Pau	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 23:00:03.42	\N	\N	USER	read	text	\N	f	\N
294b052f-c633-4682-8adb-738d87997cf1	drade	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 23:00:24.791	\N	\N	USER	read	text	\N	f	\N
45ad74ce-b9b4-471e-821a-eb2fe0e5f5db	Duro	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 23:00:37.276	\N	\N	USER	read	text	\N	f	\N
5a5e16ca-65c8-4553-8453-df3a734379fd	Fala	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 23:01:01.995	\N	\N	USER	read	text	\N	f	\N
5a0f29c8-1dcb-420a-b85f-6837303d4064	Isso mesmo, meu parceiro. Você só paga na entrega, quando o produto estiver na sua mão.\n\nPra eu te passar os valores, qual kit você pensou em pegar?	6c2666ac-0282-4eb7-9f2b-691cd4b6c96e	2025-12-02 23:45:09.157	\N	\N	MODEL	sent	text	\N	f	\N
eb8a5d88-5615-4878-aec6-b271fd2917f0	Ãudio 07 fluxo V8 fechamento.opus	6c2666ac-0282-4eb7-9f2b-691cd4b6c96e	2025-12-02 23:49:56.971	https://portfolioalex.com.br/boot-vendas/a3d219db-de1d-410d-8acb-28b99b020d13-Ãudio_07_fluxo_V8_fechamento.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
cc5caec5-9e3b-464b-944d-8d1b248f2c64	PreÃ§o com dois potes inicial.png	6c2666ac-0282-4eb7-9f2b-691cd4b6c96e	2025-12-02 23:50:24.102	https://portfolioalex.com.br/boot-vendas/884ba18d-926d-4dbb-a9f2-1f953b20a7ad-PreÃ§o_com_dois_potes_inicial.png	image/png	MODEL	sent	image	\N	f	\N
c701851c-cbd4-4a8a-885d-9583ae30b9b5	Ãudio 08 fluxo V8.opus	6c2666ac-0282-4eb7-9f2b-691cd4b6c96e	2025-12-02 23:52:11.756	https://portfolioalex.com.br/boot-vendas/f57a2e79-6a63-48f3-b02e-c3afd8080219-Ãudio_08_fluxo_V8.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
4a30665a-531a-4db2-a522-42892eae3e40	Ãudio 7.opus	6c2666ac-0282-4eb7-9f2b-691cd4b6c96e	2025-12-02 23:53:48.891	https://portfolioalex.com.br/boot-vendas/723ff452-a277-402f-981f-8dc97eb90e18-Ãudio_7.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
ff9d2910-51ce-4fbb-93f5-88ea585b4b6e	Ãudio remarketing.opus	0a98db52-8064-427c-a905-768551b23599	2025-12-02 23:57:10.579	https://portfolioalex.com.br/boot-vendas/d0c95ac0-ddff-4ced-abc3-325a1c0f1cf4-Ãudio_remarketing.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
622f2529-baf0-4812-bb7e-b81058197af5	Ãudio do WhatsApp de 2025-12-02 Ã (s) 21.25.41_cbd818b7.opus	0a98db52-8064-427c-a905-768551b23599	2025-12-03 00:26:15.011	https://portfolioalex.com.br/boot-vendas/052c6ce7-3b71-4a14-9351-cf52f1d59b69-Ãudio_do_WhatsApp_de_2025-12-02_Ã_(s)_21.25.41_cbd818b7.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
d1597b88-e112-466b-ae68-23c81588834b	Ãudio 2.opus	0a98db52-8064-427c-a905-768551b23599	2025-12-03 00:28:14.709	https://portfolioalex.com.br/boot-vendas/42f603d5-7bee-45f4-8382-4acea8c07795-Ãudio_2.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
e6797b94-3059-4602-8243-29005c410d8a	WhatsApp Video 2025-07-22 at 12.48.12.mp4	0a98db52-8064-427c-a905-768551b23599	2025-12-03 00:28:59.274	https://portfolioalex.com.br/boot-vendas/1358eb27-9c7d-46fd-94e7-d1c0d7b9ebd3-WhatsApp_Video_2025-07-22_at_12.48.12.mp4	video/mp4	MODEL	sent	video	\N	f	\N
0e5d5fbf-021c-4dfd-82fb-bb6584dbb169	audio 3.opus	0a98db52-8064-427c-a905-768551b23599	2025-12-03 00:32:06.902	https://portfolioalex.com.br/boot-vendas/bea24b9b-a947-42f1-a7f8-4b5d1c416bb3-audio_3.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
14178861-3c43-4e1c-ab83-d0918af8e8e7	Ãudio 4.opus	0a98db52-8064-427c-a905-768551b23599	2025-12-03 00:33:05.511	https://portfolioalex.com.br/boot-vendas/63f42351-8f50-4b19-9453-161c03b11f65-Ãudio_4.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
ff563a82-57b1-495f-a06a-434ac9b2ff3f	fechamento.opus	0a98db52-8064-427c-a905-768551b23599	2025-12-03 00:40:26.449	https://portfolioalex.com.br/boot-vendas/8c1081b8-7410-41ca-ac4a-ae924fbd427a-fechamento.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
88c1e742-97ff-4443-9498-e6e419c56ec7	PreÃ§o com dois potes inicial.png	0a98db52-8064-427c-a905-768551b23599	2025-12-03 00:40:53.824	https://portfolioalex.com.br/boot-vendas/baaae00c-bf11-414d-9614-ecb7abf72b17-PreÃ§o_com_dois_potes_inicial.png	image/png	MODEL	sent	image	\N	f	\N
ae6a7047-0bde-4531-85f1-972a1b77c04e	Ãudio 6.opus	0a98db52-8064-427c-a905-768551b23599	2025-12-03 00:43:07.936	https://portfolioalex.com.br/boot-vendas/c1ee5ab0-d1df-4ba8-a752-4ab1f2813977-Ãudio_6.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
f3808c35-96de-4126-a2d6-300e3a93c0aa	Me diz, qual dos kits acima mais te interessou? Me passa seu CEP e endereço completo que eu já faço seu agendamento.\n	0a98db52-8064-427c-a905-768551b23599	2025-12-03 00:43:50.933	\N	\N	MODEL	sent	text	\N	f	\N
486ea7e6-3348-448a-9adc-a3237f81ff9a	Boa, meu amigo! Pra eu agilizar e ver a disponibilidade pra você, me manda seu CEP e o número da sua casa, por favor.	fb09b918-80dd-4acf-9410-506d66127311	2025-12-03 00:49:46.098	\N	\N	MODEL	sent	text	\N	f	\N
90b1b27d-2983-4885-872c-65c36e0721d1	[audio recebido]	0a98db52-8064-427c-a905-768551b23599	2025-12-03 00:20:46.413	https://portfolioalex.com.br/boot-vendas/26e64cd9-7cd5-4db0-80c9-ca771dc27266-0a98db52-8064-427c-a905-768551b23599-1764721243273-received.ogg	audio/ogg	USER	read	audio	\N	f	\N
4a4e5704-a952-4e18-a4ff-5d1a2e0a1373	PreÃ§o com dois potes inicial.png	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 14:57:53.499	https://portfolioalex.com.br/boot-vendas/5e327c8f-5f63-467b-bf6f-6ce6023f61f1-PreÃ§o_com_dois_potes_inicial.png	image/png	MODEL	sent	image	\N	f	\N
1879b0fa-4826-4af8-9411-919344003e44	audio-1764773886094.webm	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 14:58:11.852	https://portfolioalex.com.br/boot-vendas/aaf6f590-706e-4aad-bfd3-fbde93eef3d5-audio-1764773886094.webm	audio/webm	MODEL	sent	audio	\N	f	\N
95af74e6-b4f8-4d74-823b-3347c44fbd42	[audio recebido]	0a98db52-8064-427c-a905-768551b23599	2025-12-03 00:36:22.756	https://portfolioalex.com.br/boot-vendas/127c78ab-9fdc-4434-a6d8-aa7abc201afe-0a98db52-8064-427c-a905-768551b23599-1764722179847-received.ogg	audio/ogg	USER	read	audio	\N	f	\N
bd4d0cdc-69c6-4211-9513-df364581fa9c	Oi	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 17:00:44.644	\N	\N	USER	read	text	wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDNTQwRkJERUVFMDc2Q0EwRDM2MkZDRDUxRjE3Nzg5AA==	f	\N
81cb2a5b-89e7-4b84-9413-f437d103c1d5	[audio recebido]	6c2666ac-0282-4eb7-9f2b-691cd4b6c96e	2025-12-02 23:44:54.182	https://portfolioalex.com.br/boot-vendas/46e4a087-c853-41d7-b393-b2c3160a9a3c-6c2666ac-0282-4eb7-9f2b-691cd4b6c96e-1764719091176-received.ogg	audio/ogg	USER	read	audio	\N	f	\N
1d871b8e-d218-4f32-8898-22938909266f	audio-1764797772902.webm	c38aeb5c-d99a-422c-89d9-3b18ef290035	2025-12-03 21:36:20.251	https://portfolioalex.com.br/boot-vendas/e90aaaf6-9cea-47a7-bcc9-449c3c8ffcad-audio-1764797772902.webm	audio/webm	MODEL	sent	audio	\N	f	\N
4aec86b5-4083-48a2-8981-9346d0cf0e79	audio-1765016560219.webm	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 10:22:46.195	https://portfolioalex.com.br/boot-vendas/4b1a0907-ddeb-4fc7-82f3-9511a5fab6ea-audio-1765016560219.webm	audio/webm	MODEL	sent	audio	\N	f	\N
6df74841-dd27-4e9d-b44a-4e2f3c8d540c	E lembrando que o pagamento é somente na entrega podendo dividir em 12x no cartão 	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-09 14:10:59.024	\N	\N	MODEL	sent	text	\N	f	\N
91acaa63-c284-43c1-bd49-4233016e3a5a	Ãudio 01 SaudaÃ§ao V8.opus	fb09b918-80dd-4acf-9410-506d66127311	2025-12-03 00:51:37.059	https://portfolioalex.com.br/boot-vendas/2b82de5b-8d0d-485a-ac50-46084b8fba96-Ãudio_01_SaudaÃ§ao_V8.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
ad70f75e-8223-4af2-9f4a-8d1d290cf430	[audio recebido]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 14:58:30.535	https://portfolioalex.com.br/boot-vendas/b855023b-fee8-4c40-a9b8-f8c5521b0c66-8eab1ee3-4ee6-4005-820e-f5ba9c0252bb-1764773907621-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDMDFDQzc0NTI3OEYxQzY0MjdEODI4ODg3RkUyODFBAA==	f	\N
f480c35c-6d34-423e-ae68-7b01f4ed00c0	audio 7.opus	fb09b918-80dd-4acf-9410-506d66127311	2025-12-03 00:54:55.735	https://portfolioalex.com.br/boot-vendas/368a6adb-9ba7-4b94-b335-ac6d5e12fa39-audio_7.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
0efa66db-edcd-4f2e-8aa0-eb4eede8e253	Ãudio 9.opus	fb09b918-80dd-4acf-9410-506d66127311	2025-12-03 00:55:16.617	https://portfolioalex.com.br/boot-vendas/7092b1b1-d627-4d4a-b8a0-da556238ec18-Ãudio_9.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
1a538b6c-5c61-4f40-a5f5-25ab0819cb93	WhatsApp Video 2025-07-22 at 12.48.12.mp4	fb09b918-80dd-4acf-9410-506d66127311	2025-12-03 00:56:00.968	https://portfolioalex.com.br/boot-vendas/293255a9-811c-4a02-9885-290a4aa2cd86-WhatsApp_Video_2025-07-22_at_12.48.12.mp4	video/mp4	MODEL	sent	video	\N	f	\N
285cc761-1c2f-4177-9099-5594e0ad5ac4	WhatsApp Video 2025-07-19 at 14.31.49.mp4	fb09b918-80dd-4acf-9410-506d66127311	2025-12-03 00:56:45.166	https://portfolioalex.com.br/boot-vendas/c6ded5cf-7b6b-4bcd-8b19-c996fd42611a-WhatsApp_Video_2025-07-19_at_14.31.49.mp4	video/mp4	MODEL	sent	video	\N	f	\N
a58c255a-1c8b-4b1d-b4b1-176dd1f6ffb1	audio 10.opus	fb09b918-80dd-4acf-9410-506d66127311	2025-12-03 01:01:05.092	https://portfolioalex.com.br/boot-vendas/a7b3ae5e-2abb-4005-b599-bc932d1cb5e1-audio_10.opus	audio/ogg	MODEL	sent	audio	\N	f	\N
5c79349f-d7b2-4927-a001-566d8ee7e2f7	audio-1764773942322.webm	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 14:59:09.101	https://portfolioalex.com.br/boot-vendas/40a005de-4a68-4839-a2c6-5399020b21cf-audio-1764773942322.webm	audio/webm	MODEL	sent	audio	\N	f	\N
c5fffa0e-c480-4f01-b2b3-5f4dd1e2b333	audio-1764773976792.webm	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 14:59:44.462	https://portfolioalex.com.br/boot-vendas/77af55b1-f667-4c4f-a163-5ca2f5683ece-audio-1764773976792.webm	audio/webm	MODEL	sent	audio	\N	f	\N
a838106a-52f2-4673-85cc-f6f5d76a5c21	[audio recebido]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 15:00:41.264	https://portfolioalex.com.br/boot-vendas/0ccd116b-55ec-49ab-8831-96604d631884-8eab1ee3-4ee6-4005-820e-f5ba9c0252bb-1764774038189-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDOEFCMTIwODk3MzEzRTQ0MEY4MjE3MTE0RTJCRkU4AA==	f	\N
feb84463-361e-47c4-93a1-30b242201239	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	c38aeb5c-d99a-422c-89d9-3b18ef290035	2025-12-03 17:09:42.127	\N	\N	USER	read	text	wamid.HBgMNTU1MTgyMjQ2NjA0FQIAEhggQUNFMzQ2MTc2NzVGMTk3QzE3RUVBMkM4MDhFNjMzMEQA	f	\N
0c9ddd1d-8cc6-4d6b-a3d5-38fa4e7f8e4c	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	05188c44-54ca-4051-a613-793bd3352042	2025-12-03 18:30:20.843	\N	\N	USER	read	text	wamid.HBgMNTU2MTkxMTU3Nzk0FQIAEhggQUM4RDQxNDU0QzlCRkQ1MEVCQTM2RjY1RDk5NEZBQTIA	f	\N
7fa626d3-7b6c-4f16-b6f6-1080492b62b6	Olá! Vi que você tem interesse em Martelo V8.	05188c44-54ca-4051-a613-793bd3352042	2025-12-03 18:30:32.026	\N	\N	MODEL	sent	text	\N	f	\N
3a75a9c8-35a3-4919-8cb6-bbf5125db5ad	[Áudio]	05188c44-54ca-4051-a613-793bd3352042	2025-12-03 18:30:39.639	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
f4c8ad17-486d-4076-8b38-28019fb24181	audio-1764774213010.webm	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 15:03:40.762	https://portfolioalex.com.br/boot-vendas/b0db68c9-6322-491b-8777-ee5548468642-audio-1764774213010.webm	audio/webm	MODEL	sent	audio	\N	f	\N
edbc9624-6a20-419e-afdc-2bb96f4820e5	video 01.mp4	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 15:04:46.796	https://portfolioalex.com.br/boot-vendas/16c21329-e32f-450b-a5df-32199f957e2d-video_01.mp4	video/mp4	MODEL	sent	video	\N	f	\N
1cd85c8a-a2df-4225-b580-bf48a59cd92c	oi	e783acd3-892b-4032-bafd-b0d0807ece93	2026-03-22 03:27:04.053	\N	\N	MODEL	sent	text	\N	f	\N
213ea3af-2d3c-412b-89da-b947ef0ed658	video 2.mp4	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 15:07:06.253	https://portfolioalex.com.br/boot-vendas/938e1ba5-b0b4-4967-8af8-be23465c3d88-video_2.mp4	video/mp4	MODEL	sent	video	\N	f	\N
0507ae3d-c10a-4f40-a080-dff1281e0530	audio-1764774486752.webm	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 15:08:12.818	https://portfolioalex.com.br/boot-vendas/911a9072-081d-4766-abb4-f559c13be7a0-audio-1764774486752.webm	audio/webm	MODEL	sent	audio	\N	f	\N
4cac42b9-548c-4c0d-b1c3-fb134d6042b0	Olá! Vi que você tem interesse em Martelo V8.	c38aeb5c-d99a-422c-89d9-3b18ef290035	2025-12-03 17:09:53.751	\N	\N	MODEL	sent	text	\N	f	\N
db5d5399-dec6-4f19-aade-09257f86e14a	[Áudio]	c38aeb5c-d99a-422c-89d9-3b18ef290035	2025-12-03 17:10:01.846	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
7a3fc561-32f7-41f7-8c98-d0ebf73b1435	[Áudio]	c38aeb5c-d99a-422c-89d9-3b18ef290035	2025-12-03 17:10:25.744	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
88adfc6b-c751-4321-81c8-9e0d62ae8a51	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	c38aeb5c-d99a-422c-89d9-3b18ef290035	2025-12-03 17:10:37.635	\N	\N	MODEL	sent	text	\N	f	\N
d63c0eb9-3b5f-4966-a0b5-2ef181e876c0	[audio recebido]	c38aeb5c-d99a-422c-89d9-3b18ef290035	2025-12-03 17:12:50.989	https://portfolioalex.com.br/boot-vendas/c29d4dd3-74e3-422c-bf22-ef9114e825ed-c38aeb5c-d99a-422c-89d9-3b18ef290035-1764781967925-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU1MTgyMjQ2NjA0FQIAEhggQUNDRUIxQTQyQkU1MDU1MjgyRTc0QUI5QzI4OEZFRDQA	f	\N
f11f6cc0-ffb2-4b5b-b7e4-91f771088370	[Áudio]	05188c44-54ca-4051-a613-793bd3352042	2025-12-03 18:31:03.581	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
05838c51-1d9d-4702-ba19-11eee7e5ead2	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	05188c44-54ca-4051-a613-793bd3352042	2025-12-03 18:31:15.652	\N	\N	MODEL	sent	text	\N	f	\N
29fc0547-3aa5-4d0c-95fb-72155a850692	[audio recebido]	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 20:03:37.966	https://portfolioalex.com.br/boot-vendas/b92ba217-a6ab-4ab4-85e0-ff5ed70e5fe3-de7c8eb6-66db-4792-be5b-e3be515219da-1764792215070-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDRkIzNjYzRjAwNkExNDQ2RTk3RkJFNjgyMDkyMDlCAA==	f	\N
ecc18ce1-4553-4ec0-8dad-a39d17b9b96b	[audio recebido]	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 20:03:46.508	https://portfolioalex.com.br/boot-vendas/2fcb5d31-892d-4901-8ba4-5872ea7d47d7-de7c8eb6-66db-4792-be5b-e3be515219da-1764792223540-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDQTUzNkIwREMxOEI4MUQxNUQwQjA5OUI1MDdDN0FBAA==	f	\N
d8b7d4c8-e1fb-42ac-bd9a-74b6b068532c	audio-1764792336634.webm	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 20:05:45.149	https://portfolioalex.com.br/boot-vendas/7d5cc690-7a16-452b-bdf1-b7b3d69093ba-audio-1764792336634.webm	audio/webm	MODEL	sent	audio	\N	f	\N
bf715253-4eb9-4f97-b50a-1f9988689c03	audio-1764792485854.webm	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 20:08:12.633	https://portfolioalex.com.br/boot-vendas/8846558b-9f50-455c-a47b-db8402fba29d-audio-1764792485854.webm	audio/webm	MODEL	sent	audio	\N	f	\N
1b053d45-00a3-4d1a-9d4c-fa7eeea43f59	Salv	d8604e51-2964-4f12-ae0b-ec206a5a522b	2025-12-03 23:22:50.972	\N	\N	USER	read	text	wamid.HBgNNTUxMTk0NzU0OTQ1NxUCABIYIEFDODgxODExRTA5RDM2OUJGQUM3QzI3OUJCODczQzZBAA==	f	\N
578b247e-0b68-49c2-8917-1b4ed827fb00	[Áudio]	892a2b5a-73db-42e9-808f-e173cb529183	2025-12-04 00:32:52.914	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
cc51724d-4037-4593-872f-c8180d15e6d2	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	892a2b5a-73db-42e9-808f-e173cb529183	2025-12-04 00:33:04.785	\N	\N	MODEL	sent	text	\N	f	\N
e0858f7a-9567-4689-925b-2bc871ed785e	[audio recebido]	d8604e51-2964-4f12-ae0b-ec206a5a522b	2025-12-04 00:35:41.396	https://portfolioalex.com.br/boot-vendas/75cf7bb3-91b1-47ab-bd48-6fdc61436e20-d8604e51-2964-4f12-ae0b-ec206a5a522b-1764808538429-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUxMTk0NzU0OTQ1NxUCABIYIEFDRTkwM0E1RTM1QUExRUNGN0VGRTU3NEQwMkYzRjdGAA==	f	\N
45b11e0d-3212-4199-bd26-7c86ea2e814b	remarketing-dia-seguinte.mp3	fb09b918-80dd-4acf-9410-506d66127311	2025-12-03 14:31:32.292	https://portfolioalex.com.br/boot-vendas/4c5cb9e0-f145-43cf-af01-b3e7042c3d9d-remarketing-dia-seguinte.mp3	audio/mpeg	MODEL	sent	audio	\N	f	\N
5212a831-b9cc-495b-ae8f-61194897231f	remarketing-dia-seguinte.mp3	0a98db52-8064-427c-a905-768551b23599	2025-12-03 14:31:55.088	https://portfolioalex.com.br/boot-vendas/637f3905-296a-4d5a-83eb-43dab441912e-remarketing-dia-seguinte.mp3	audio/mpeg	MODEL	sent	audio	\N	f	\N
3854c83e-a768-433c-a969-b50a3d750142	remarketing-dia-seguinte.mp3	6c2666ac-0282-4eb7-9f2b-691cd4b6c96e	2025-12-03 14:32:10.568	https://portfolioalex.com.br/boot-vendas/3ce67b9b-7d4f-47da-a89e-70ece1ef4d6d-remarketing-dia-seguinte.mp3	audio/mpeg	MODEL	sent	audio	\N	f	\N
efb80501-b4a6-4b26-8876-59d8bff56d24	remarketing-dia-seguinte.mp3	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 14:32:29.866	https://portfolioalex.com.br/boot-vendas/4472316f-9a1d-4583-b271-a0b99603f81f-remarketing-dia-seguinte.mp3	audio/mpeg	MODEL	sent	audio	\N	f	\N
9ec04a32-0610-466c-95ce-8ab8026918f9	audio-1764774522474.webm	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 15:08:48.823	https://portfolioalex.com.br/boot-vendas/b0b7da35-6d35-485a-b98e-dd0fe3086bdd-audio-1764774522474.webm	audio/webm	MODEL	sent	audio	\N	f	\N
8aa0fc7f-ba09-4da8-9e07-0d342fc2769f	audio-1764774686433.webm	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 15:11:33.399	https://portfolioalex.com.br/boot-vendas/ab608b6f-9861-4cb7-a90a-a599748a3a26-audio-1764774686433.webm	audio/webm	MODEL	sent	audio	\N	f	\N
6bf55ad0-a2d8-4ff2-974f-6cd139693b5d	audio-1764784274579.webm	c38aeb5c-d99a-422c-89d9-3b18ef290035	2025-12-03 17:51:22.211	https://portfolioalex.com.br/boot-vendas/4e4220e1-6407-41f5-a6a8-aecaefd950ff-audio-1764784274579.webm	audio/webm	MODEL	sent	audio	\N	f	\N
88eafd5e-5739-48e2-83f7-4cd605a742e2	Fot	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 19:53:23.588	\N	\N	USER	read	text	wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDRTNCMEFBM0NEQTZGQkIyMkY4QkU3MEJDMzdCRjczAA==	f	\N
0c5bba5c-afd0-4527-9aad-4cd1c3f4d6a8	Foto	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 19:53:28.673	\N	\N	USER	read	text	wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDN0E3MjY3OTBBNEI4QjZBNUU3RDhFNjg1NEI0N0RGAA==	f	\N
6921e357-6e43-4ad4-8e97-886a85a8e218	Oi	cdac593d-013a-4ad0-85c0-cae0da5dcd45	2025-12-03 21:23:51.499	\N	\N	USER	read	text	wamid.HBgMNTU3MzkxMDQ0OTYzFQIAEhggQUMyM0YzNzBBQkQwQjRBNkRCNTk2MDkxRDNFMzkzNkQA	f	\N
f9a8dabe-7c8c-44e1-a88b-e841e56db7a5	audio-1764804990802.webm	d8604e51-2964-4f12-ae0b-ec206a5a522b	2025-12-03 23:36:39.425	https://portfolioalex.com.br/boot-vendas/eb63dbe9-37a9-4b74-bb3b-44b43ede1adb-audio-1764804990802.webm	audio/webm	MODEL	sent	audio	\N	f	\N
25c93743-288b-470e-b578-0e280dadcd29	audio-1764805024916.webm	d8604e51-2964-4f12-ae0b-ec206a5a522b	2025-12-03 23:37:12.034	https://portfolioalex.com.br/boot-vendas/ce131e16-f86c-4410-ae49-1e3a8da64deb-audio-1764805024916.webm	audio/webm	MODEL	sent	audio	\N	f	\N
7c30539f-b606-4085-805d-9a6770de18d0	audio-1764805104086.webm	d8604e51-2964-4f12-ae0b-ec206a5a522b	2025-12-03 23:38:30.012	https://portfolioalex.com.br/boot-vendas/ebb58cb9-332d-4039-a0b7-aa6ff6110da6-audio-1764805104086.webm	audio/webm	MODEL	sent	audio	\N	f	\N
72ce44b8-f993-4f86-b491-ee9a8746ae7a	Olá! Vi que você tem interesse em Martelo V8.	892a2b5a-73db-42e9-808f-e173cb529183	2025-12-04 00:32:18.833	\N	\N	MODEL	sent	text	\N	f	\N
ada8e11e-e42b-4ef5-a6fc-96e6fb5bda78	[Áudio]	892a2b5a-73db-42e9-808f-e173cb529183	2025-12-04 00:32:28.313	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
82616877-dfaa-4efe-9df0-01a6eb5bbc28	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	892a2b5a-73db-42e9-808f-e173cb529183	2025-12-04 00:32:07.197	\N	\N	USER	read	text	wamid.HBgNNTUxMjk4MTY2MjM2NBUCABIYIEFDOTgzQUQyOURGMEI0NzIzRjA0RDA3REIyMTQxNzQ4AA==	f	\N
e54d0675-56ef-4929-a23e-09210f1d3bd0	audio-1764809769681.webm	d8604e51-2964-4f12-ae0b-ec206a5a522b	2025-12-04 00:56:20.426	https://portfolioalex.com.br/boot-vendas/d3886a4c-93de-4741-b8d8-d916ea2848c6-audio-1764809769681.webm	audio/webm	MODEL	sent	audio	\N	f	\N
318471ef-8105-4422-b308-6c65ef20ed1c	audio-1764809804242.webm	d8604e51-2964-4f12-ae0b-ec206a5a522b	2025-12-04 00:56:50.555	https://portfolioalex.com.br/boot-vendas/1ff9b587-310e-4548-ab5f-e7aef45f3f1f-audio-1764809804242.webm	audio/webm	MODEL	sent	audio	\N	f	\N
5c8d599b-b1c7-4b14-91c2-8f0e88694014	[audio recebido]	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-05 14:49:57.712	https://portfolioalex.com.br/boot-vendas/4c981102-a2f9-40b0-8941-e186ca8df3be-dddddb05-1f22-4d12-979f-fc6de57a5a28-1764946194552-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUxMTk0NTM1ODA1MBUCABIYIEFDOTY3Mjk0RDI0MjkwQThDQkU4NzMxQTQ0Q0ZGMkVCAA==	f	\N
c3f48086-92b6-4efa-8886-2f1e08e11162	Opa, tudo bom? 👋 Aqui é o Alex, especialista em ejaculação precoce e disfunção erétil.	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-05 14:57:27.855	\N	\N	MODEL	sent	text	\N	f	\N
54421917-9044-45d2-b6c2-46c2bbe4eae9	Vi que você tem interesse no Martelo V8 para dar um 'up' na sua saúde masculina. Fica tranquilo que nosso papo aqui é 100% sigiloso, beleza? 🔒	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-05 14:57:51.123	\N	\N	MODEL	sent	text	\N	f	\N
633892df-5b6f-4bca-bd8b-bb3934bfd1a8	Pra eu te explicar direitinho como funciona, me diz uma coisa rápida:\n\nHoje, o que mais te incomoda? É a falta de duração (terminar rápido demais) ou a falta de firmeza na hora H?	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-05 14:58:27.312	\N	\N	MODEL	sent	text	\N	f	\N
999be16a-df45-492c-af94-609fee349269	O audio que você mandou veio mudo, se puder mandar novamente com a sua dúvida eu já consigo te ajudar 	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-05 14:59:23.522	\N	\N	MODEL	sent	text	\N	f	\N
f0b0fb20-4c50-456c-8017-b3e0c26e24ea	[audio recebido]	fb09b918-80dd-4acf-9410-506d66127311	2025-12-03 00:49:26.592	https://portfolioalex.com.br/boot-vendas/dff3721d-9a97-4e2f-8208-08dffa79479f-fb09b918-80dd-4acf-9410-506d66127311-1764722963662-received.ogg	audio/ogg	USER	read	audio	\N	f	\N
ecf81daf-e694-45ab-8b2b-a81e13587104	[audio recebido]	fb09b918-80dd-4acf-9410-506d66127311	2025-12-03 00:50:07.314	https://portfolioalex.com.br/boot-vendas/a5c5838f-60c3-455d-90ae-e91dfba9b84f-fb09b918-80dd-4acf-9410-506d66127311-1764723004205-received.ogg	audio/ogg	USER	read	audio	\N	f	\N
ff58a360-e358-48c7-8d93-8592a0be7601	[audio recebido]	fb09b918-80dd-4acf-9410-506d66127311	2025-12-03 00:50:50.13	https://portfolioalex.com.br/boot-vendas/a385a353-fc23-418e-90e2-2a45ca3b2142-fb09b918-80dd-4acf-9410-506d66127311-1764723047066-received.ogg	audio/ogg	USER	read	audio	\N	f	\N
e4615a07-54cc-4679-9b99-837b5db47a89	[audio recebido]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:54:33.692	https://portfolioalex.com.br/boot-vendas/5bc321d8-460e-418b-8d91-1016b4f1857f-8eab1ee3-4ee6-4005-820e-f5ba9c0252bb-1764716070255-received.ogg	audio/ogg	USER	read	audio	\N	f	\N
4c0b1199-8255-4b0f-b6d4-b6c52a29645d	Oi	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:53:48.17	\N	\N	USER	read	text	\N	f	\N
761bdedb-4a5c-482b-8134-f844c148156c	[audio recebido]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:55:14.603	https://portfolioalex.com.br/boot-vendas/05bb1cef-dcaf-4e35-b167-0a1f597d3ba2-8eab1ee3-4ee6-4005-820e-f5ba9c0252bb-1764716111319-received.ogg	audio/ogg	USER	read	audio	\N	f	\N
c39c3756-8926-44c7-8532-672f10c19f28	[audio recebido]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:55:58.993	https://portfolioalex.com.br/boot-vendas/1079e07a-763e-4e0a-841f-02dc22e53da9-8eab1ee3-4ee6-4005-820e-f5ba9c0252bb-1764716156075-received.ogg	audio/ogg	USER	read	audio	\N	f	\N
810539a0-89fb-4f17-9419-3ecb219cda8e	[audio recebido]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:56:46.614	https://portfolioalex.com.br/boot-vendas/5a8a9a0e-4e7b-424a-b625-f6f2beb61f3b-8eab1ee3-4ee6-4005-820e-f5ba9c0252bb-1764716203642-received.ogg	audio/ogg	USER	read	audio	\N	f	\N
2b1fe65f-1d50-446a-b769-e669bf9db762	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:57:28.604	\N	\N	USER	read	text	\N	f	\N
d0b558a3-f82a-445c-8771-4103789344d7	Oi	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:58:02.501	\N	\N	USER	read	text	\N	f	\N
4db863c5-413a-4d59-a036-2f583426ec9e	Ok	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 22:58:04.17	\N	\N	USER	read	text	\N	f	\N
e86d089a-4fa4-400e-a1c7-ca89911e563d	Manda	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 23:01:51.005	\N	\N	USER	read	text	\N	f	\N
ad3dbfd8-9f99-4dab-975c-9ee808df6253	[audio recebido]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-02 23:03:50.554	https://portfolioalex.com.br/boot-vendas/dd248777-7b4f-4b93-86ac-04bc2a0141ea-8eab1ee3-4ee6-4005-820e-f5ba9c0252bb-1764716627424-received.ogg	audio/ogg	USER	read	audio	\N	f	\N
05c52771-753a-4e95-be64-5601171c9e89	[audio recebido]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-03 14:45:17.078	https://portfolioalex.com.br/boot-vendas/90602ea1-1926-4100-b30e-654006ccbff4-8eab1ee3-4ee6-4005-820e-f5ba9c0252bb-1764773114021-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDMEIzODZGRUEwQkM3RDYyQTZFMzc3OEUyN0U2QzczAA==	f	\N
d2c0335c-6ce3-48b0-ab99-782afafb33df	Olá! Vi que você tem interesse em Martelo V8.	e9312b17-7de7-469a-90f7-a078baaeeffd	2025-12-03 15:58:06.087	\N	\N	MODEL	sent	text	\N	f	\N
8ad66ff4-0bb1-457d-bea8-e31433be7506	[Áudio]	e9312b17-7de7-469a-90f7-a078baaeeffd	2025-12-03 15:58:14.256	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
60a4f7e8-a66e-4e0d-9329-624af324b016	[Áudio]	e9312b17-7de7-469a-90f7-a078baaeeffd	2025-12-03 15:58:37.929	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
42b62569-2bbb-4747-b214-256825f4a295	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	e9312b17-7de7-469a-90f7-a078baaeeffd	2025-12-03 15:58:49.668	\N	\N	MODEL	sent	text	\N	f	\N
58ca7699-3744-47f1-8056-8d71a66905f1	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	e9312b17-7de7-469a-90f7-a078baaeeffd	2025-12-03 15:57:54.749	\N	\N	USER	read	text	wamid.HBgMNTUzNzk5MzIzMTcyFQIAEhggQUM0RjQ4Q0VGRUM3Nzg5QUIyNkYwNkE1NEJGMDM1REEA	f	\N
840d06cb-e3b9-4b92-9511-bc33fe1a5249	audio-1764784355270.webm	c38aeb5c-d99a-422c-89d9-3b18ef290035	2025-12-03 17:52:42.696	https://portfolioalex.com.br/boot-vendas/b35e46d4-fdf1-401e-9719-19e4503acc37-audio-1764784355270.webm	audio/webm	MODEL	sent	audio	\N	f	\N
5f7d6710-3691-4ee9-99ab-62f98a1d1e9a	video ok 01.mp4	c38aeb5c-d99a-422c-89d9-3b18ef290035	2025-12-03 17:54:18.364	https://portfolioalex.com.br/boot-vendas/549f1009-5a4f-48dc-9c1f-33d2d41e6c39-video_ok_01.mp4	video/mp4	MODEL	sent	video	\N	f	\N
3d4cb9aa-1a0b-4400-9e42-a8da591ce50e	video ok 02.mp4	c38aeb5c-d99a-422c-89d9-3b18ef290035	2025-12-03 17:54:34.088	https://portfolioalex.com.br/boot-vendas/d82324c2-76dd-4887-89b5-cc7da1334273-video_ok_02.mp4	video/mp4	MODEL	sent	video	\N	f	\N
a64274c8-c5f7-4298-8e10-bc9f44998568	audio-1764784544554.webm	c38aeb5c-d99a-422c-89d9-3b18ef290035	2025-12-03 17:55:51.506	https://portfolioalex.com.br/boot-vendas/b3b102b6-f318-4155-81c0-9c3abb31edc7-audio-1764784544554.webm	audio/webm	MODEL	sent	audio	\N	f	\N
d85d78e6-c4e1-4ecc-807b-25a6937e15a8	audio-1764784597352.webm	c38aeb5c-d99a-422c-89d9-3b18ef290035	2025-12-03 17:56:43.682	https://portfolioalex.com.br/boot-vendas/9db3e8de-b3d6-4636-a9ec-89390fa5141a-audio-1764784597352.webm	audio/webm	MODEL	sent	audio	\N	f	\N
8f9830b0-c09b-457a-9d13-f6f225ecf399	Eu vou te ajudar a escolher o tratamento ideal 👍	c38aeb5c-d99a-422c-89d9-3b18ef290035	2025-12-03 17:57:07.326	\N	\N	MODEL	sent	text	\N	f	\N
50203511-97a4-4cb2-a108-9ce8f379213e	[audio recebido]	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 19:54:05.801	https://portfolioalex.com.br/boot-vendas/a5f172df-d798-48fd-bfd7-2c77861c9291-de7c8eb6-66db-4792-be5b-e3be515219da-1764791642541-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDNkVGRDA0MzNGRUU5RkZDMDlBMEE2OUI4RjY3QTZBAA==	f	\N
812140f0-bea9-4274-ac8b-a428ac524f59	audio-1764791841747.webm	de7c8eb6-66db-4792-be5b-e3be515219da	2025-12-03 19:57:29.676	https://portfolioalex.com.br/boot-vendas/cd38a2e2-c9fb-4ed0-a879-5db12322bd05-audio-1764791841747.webm	audio/webm	MODEL	sent	audio	\N	f	\N
14ebfcf4-8c00-4f6c-8ebd-353a2bf29681	audio-1764797374962.webm	cdac593d-013a-4ad0-85c0-cae0da5dcd45	2025-12-03 21:29:42.356	https://portfolioalex.com.br/boot-vendas/befd6c6f-2f4b-42f9-b6cc-96452c9eb4b6-audio-1764797374962.webm	audio/webm	MODEL	sent	audio	\N	f	\N
961714fa-1a64-42f7-a005-3d4982a76a99	audio-1764797414096.webm	cdac593d-013a-4ad0-85c0-cae0da5dcd45	2025-12-03 21:30:20.402	https://portfolioalex.com.br/boot-vendas/6b7a5213-23f0-4407-828c-fb04b76abeb8-audio-1764797414096.webm	audio/webm	MODEL	sent	audio	\N	f	\N
b9def7a7-5603-4db5-bdcd-b18e39c74bd6	[audio recebido]	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-05 16:06:01.452	https://portfolioalex.com.br/boot-vendas/beed25f4-4e72-4cf7-83a6-27d553450376-dddddb05-1f22-4d12-979f-fc6de57a5a28-1764950758256-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUxMTk0NTM1ODA1MBUCABIYIEFDODRGM0Y4RUJGM0QwN0M1QUVGRTkyRDJGQUE0NUI1AA==	f	\N
fb34dd2d-991b-4a50-97f3-903a28408ac6	audio-1764951560672.webm	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-05 16:19:34.952	https://portfolioalex.com.br/boot-vendas/91406b14-32ac-4aa5-8eb8-34b82e7c6cba-audio-1764951560672.webm	audio/webm	MODEL	sent	audio	\N	f	\N
58c4511c-0222-4041-931d-8dd93ecb97f1	[audio recebido]	691d8647-303a-4460-b261-1134f4b02e5b	2025-12-05 16:05:29.502	https://portfolioalex.com.br/boot-vendas/5091c5c6-df77-407e-8c48-93154d8f7a18-691d8647-303a-4460-b261-1134f4b02e5b-1764950726396-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUyMTk5MDQ4MzE0NBUCABIYIEFDRDMyM0RENkI4MUJERkZGREUxODU3QTJDMTM3ODQxAA==	f	\N
3dff8999-7492-4409-807f-34b2a777afc8	Opa	691d8647-303a-4460-b261-1134f4b02e5b	2025-12-05 16:05:29.944	\N	\N	USER	read	text	wamid.HBgNNTUyMTk5MDQ4MzE0NBUCABIYIEFDQTAxODc2MDkyRjY1QjgzRDczOUE5QjFCQ0NCRDMxAA==	f	\N
8571fa18-43e4-4980-8f6d-2094aaf36cd3	audio-1764951648951.webm	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-05 16:20:57.423	https://portfolioalex.com.br/boot-vendas/8bbbe83a-d3bc-4daf-ae89-a9d4ff2cb956-audio-1764951648951.webm	audio/webm	MODEL	sent	audio	\N	f	\N
0ae72253-aed6-4a42-9780-99994c4ae9e2	Opa, tudo bom? 👋 Aqui é o Alex, especialista em ejaculação precoce e disfunção erétil.	691d8647-303a-4460-b261-1134f4b02e5b	2025-12-05 16:22:13.184	\N	\N	MODEL	sent	text	\N	f	\N
a5bd54b3-aaa0-41e8-a5c8-358864855a76	Vi que você tem interesse no Martelo V8 para dar um 'up' na sua saúde masculina. Fica tranquilo que nosso papo aqui é 100% sigiloso, beleza? 🔒	691d8647-303a-4460-b261-1134f4b02e5b	2025-12-05 16:22:41.719	\N	\N	MODEL	sent	text	\N	f	\N
fd57536c-cd7e-41ee-9221-2ca051983249	Pra eu te explicar direitinho como funciona, me diz uma coisa rápida:\n\nHoje, o que mais te incomoda? É a falta de duração (terminar rápido demais) ou a falta de firmeza na hora H?	691d8647-303a-4460-b261-1134f4b02e5b	2025-12-05 16:22:55.208	\N	\N	MODEL	sent	text	\N	f	\N
ebde021f-9878-46d3-83e8-663bc4e5a435	O audio que você mandou veio mudo, se puder mandar novamente com a sua dúvida eu já consigo te ajudar 	691d8647-303a-4460-b261-1134f4b02e5b	2025-12-05 16:23:15.001	\N	\N	MODEL	sent	text	\N	f	\N
88459ea5-d48a-4e5d-a9a4-7a573825c031	Bora iniciar esse tratamento? 	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-09 14:11:36.568	\N	\N	MODEL	sent	text	\N	f	\N
cc839039-455b-4b44-a847-342827530860	audio-1764951861466.webm	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-05 16:24:28.537	https://portfolioalex.com.br/boot-vendas/ba44addc-cca5-4e0a-9d40-37223ba0adf0-audio-1764951861466.webm	audio/webm	MODEL	sent	audio	\N	f	\N
63afaf10-5084-41e0-a88d-4645f7a1b612	[audio recebido]	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-05 16:56:23.924	https://portfolioalex.com.br/boot-vendas/b4978be0-02db-409a-b7f6-395023fcad6d-dddddb05-1f22-4d12-979f-fc6de57a5a28-1764953780876-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUxMTk0NTM1ODA1MBUCABIYIEFDQTAyMTQ4MTQyODk5RTc3OURGNkI1NjA1MkJFNEJCAA==	f	\N
bb3b6a64-1ee2-4e79-ba12-a9cb5a3dea17	audio-1764953995422.webm	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-05 17:00:04.464	https://portfolioalex.com.br/boot-vendas/2c948787-348b-4ed2-b594-e3eda631c389-audio-1764953995422.webm	audio/webm	MODEL	sent	audio	\N	f	\N
e2afd651-0417-4b23-9998-6ca1ab27667f	audio-1764954062864.webm	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-05 17:01:11.072	https://portfolioalex.com.br/boot-vendas/e546e1cf-0a71-4a66-a3c7-69ec92d61cfd-audio-1764954062864.webm	audio/webm	MODEL	sent	audio	\N	f	\N
038d7b81-cc8c-46b8-8e98-b05c64751f2b	video ok 01.mp4	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-05 17:01:35.779	https://portfolioalex.com.br/boot-vendas/4341bb6d-2ad9-4b3e-ab30-fc2e6cadb22b-video_ok_01.mp4	video/mp4	MODEL	sent	video	\N	f	\N
f5017c6c-076e-400d-8d95-fb520ec647bf	video ok 02.mp4	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-05 17:01:57.026	https://portfolioalex.com.br/boot-vendas/a088aaf6-9f8f-4dd1-8fb3-4ef8a1aaa700-video_ok_02.mp4	video/mp4	MODEL	sent	video	\N	f	\N
55bcd9ba-82eb-4fb5-9964-262e0e251c0f	audio-1764954214529.webm	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-05 17:03:41.905	https://portfolioalex.com.br/boot-vendas/2d19b10c-5155-4f40-a75c-4ca4abb7faae-audio-1764954214529.webm	audio/webm	MODEL	sent	audio	\N	f	\N
776c70b4-46b6-47c8-82a0-e292c949732d	Olá! Vi que você tem interesse em Martelo V8.	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 04:05:36.974	\N	\N	MODEL	sent	text	\N	f	\N
61413673-3f0d-4302-9ae0-f0b4d5ffdc91	[Áudio]	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 04:05:56.667	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
b83bf397-f1bf-4528-9ac5-1a9036efa550	[Áudio]	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 04:06:22.091	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
4d74eafb-43d5-41c9-8a99-a0d64240bbea	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 04:06:33.945	\N	\N	MODEL	sent	text	\N	f	\N
f1fa349e-a72b-4e19-8235-5e6e68029c32	Quando os dois problemas acontecem juntos, a frustração é dobrada. Mas o tratamento resolve ambos.	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 04:36:28.97	\N	\N	MODEL	sent	text	\N	f	\N
f1bebdbb-55ec-42dc-bc48-7ea4995678ca	[Áudio]	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 04:36:46.918	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2003%20fluxo%20V8.opus?alt=media&token=067cdcfd-2be5-49aa-96cf-39da320b1caf	\N	MODEL	sent	audio	\N	f	\N
0fcc0eb3-ea7c-4407-b3b1-c45dca038a17	[Áudio]	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 04:37:06.037	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2004%20fluxo%20V8.opus?alt=media&token=7d2d96bf-8b75-4523-b8bb-e22451c08aff	\N	MODEL	sent	audio	\N	f	\N
48278656-481c-45ac-b455-9c860acd6565	[Áudio]	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 04:37:20.34	https://console.firebase.google.com/u/0/project/projeto-boot-crm-n8n/storage/projeto-boot-crm-n8n.firebasestorage.app/files?hl=pt-br	\N	MODEL	sent	audio	\N	f	\N
e93dcf18-eb37-4fb6-9959-37e7829b4f1d	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 04:05:25.478	\N	\N	USER	read	text	wamid.HBgMNTU2MTkxMDc1NDEyFQIAEhggQUM0RjJDRjUzM0JDRjk2RUQ0RDVFM0EwRkY0NEU1MjAA	f	\N
efc1b295-3c90-4dc4-bb2c-f114cc892d92	os dois	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 04:36:15.642	\N	\N	USER	read	text	wamid.HBgMNTU2MTkxMDc1NDEyFQIAEhggQUMyRDU0RjAxMjMyOTRENkI2QzNGM0IyQzM0NkVFMTQA	f	\N
03f90f11-5298-4d26-b2ce-0a040305d160	[Áudio]	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 04:37:36.435	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2006%20fluxo%20V8.opus?alt=media&token=8a8a5873-62c4-4028-b438-df8bf24456b2	\N	MODEL	sent	audio	\N	f	\N
6567808e-ea82-481f-9301-d1924128b52f	Olá! Vi que você tem interesse em Martelo V8.	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 08:21:39.939	\N	\N	MODEL	sent	text	\N	f	\N
00564429-356e-4c35-8ba3-02ee53b70700	[Áudio]	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 08:21:55.808	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
4568b91b-1b25-4c28-b24e-fd23c48aedad	[Áudio]	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 08:22:21.691	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
6e5f9487-73da-4a7a-876a-f08b7bb73e8b	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 08:22:33.581	\N	\N	MODEL	sent	text	\N	f	\N
365f641c-2780-4dc3-a51a-a41a074b673c	Quando os dois problemas acontecem juntos, a frustração é dobrada. Mas o tratamento resolve ambos.	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 08:26:07.788	\N	\N	MODEL	sent	text	\N	f	\N
b955acc9-71d7-427a-a006-b5825090d4c8	[Áudio]	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 08:26:25.717	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2003%20fluxo%20V8.opus?alt=media&token=067cdcfd-2be5-49aa-96cf-39da320b1caf	\N	MODEL	sent	audio	\N	f	\N
3bfd4f7a-4bc7-408e-a18c-1c120d1b5457	[Áudio]	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 08:26:44.655	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2004%20fluxo%20V8.opus?alt=media&token=7d2d96bf-8b75-4523-b8bb-e22451c08aff	\N	MODEL	sent	audio	\N	f	\N
7504775e-23d9-4020-9ee5-d378c7d5179d	[Áudio]	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 08:26:58.628	https://console.firebase.google.com/u/0/project/projeto-boot-crm-n8n/storage/projeto-boot-crm-n8n.firebasestorage.app/files?hl=pt-br	\N	MODEL	sent	audio	\N	f	\N
f5096711-642d-40d7-9e9a-9cfe030c0c76	[Áudio]	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 08:27:14.138	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2006%20fluxo%20V8.opus?alt=media&token=8a8a5873-62c4-4028-b438-df8bf24456b2	\N	MODEL	sent	audio	\N	f	\N
bd1f5c67-4841-4298-93d4-d6526c05dbb3	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 08:21:28.44	\N	\N	USER	read	text	wamid.HBgMNTU5MjkxMTU1OTQ5FQIAEhggQUM1RUQ2QjVCREU5RDQ3RjIxNDM5MkNGMzZFQjAxNkEA	f	\N
770c866c-064f-420a-b30f-cb4b1b65dccf	Navegador.etudo\nPenes.pequeno\nTenho.61.ano\nMeu.nome\nEfrancisco\nMoro.em.barreirinha	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 08:25:54.453	\N	\N	USER	read	text	wamid.HBgMNTU5MjkxMTU1OTQ5FQIAEhggQUM3MjE3MTg4MDg2RjY0QkZEMkU2RkRCODFCQzM3RDIA	f	\N
4d1bf3ab-bf0b-49b0-8389-73271ae16781	Nao.soquero.sabe\nOperações.pra.pode\nPaga.naora.da.emtrega\nUma.unidade	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 08:30:01.791	\N	\N	USER	read	text	wamid.HBgMNTU5MjkxMTU1OTQ5FQIAEhggQUNCRTY0M0FEOEIzOUM3RDM5MkJFMDM5ODlFQTkyRDkA	f	\N
3146a2ca-157d-4642-be3a-12c71cfea96d	Nao.pode.emvia\nOprec	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 08:34:20.037	\N	\N	USER	read	text	wamid.HBgMNTU5MjkxMTU1OTQ5FQIAEhggQUM3MzEwNjc0NUUwRTA0NDc5OUZBNkY1M0M0NEVDMDQA	f	\N
59793057-576c-4ba1-bfa4-7dd63210c7f7	IMG-20251206-WA0000.jpg	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 10:04:49.024	https://portfolioalex.com.br/boot-vendas/3c2efc81-87a9-48ae-941d-b4ef216401b7-IMG-20251206-WA0000.jpg	image/jpeg	MODEL	sent	image	\N	f	\N
47c510ad-420e-45c8-9104-390e328c878f	ola	e783acd3-892b-4032-bafd-b0d0807ece93	2026-03-22 03:32:47.046	\N	\N	MODEL	sent	text	\N	f	\N
e6acb18c-45fa-4ad2-bd6f-cd5f210f9f61	audio-1765015608559.webm	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 10:07:02.428	https://portfolioalex.com.br/boot-vendas/9dee9672-366a-4c3f-a00d-b67b0eae13d2-audio-1765015608559.webm	audio/webm	MODEL	sent	audio	\N	f	\N
af6356bf-eaea-4154-9376-3a199d9758ce	audio-1765015726594.webm	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 10:08:57.431	https://portfolioalex.com.br/boot-vendas/56cc3063-1af6-4a99-b3a4-498c9d3536e2-audio-1765015726594.webm	audio/webm	MODEL	sent	audio	\N	f	\N
3559edfe-64c6-4fb3-8ed4-b7ee3a9ae5eb	Um.pote.quanto.e	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 10:11:55.012	\N	\N	USER	read	text	wamid.HBgMNTU5MjkxMTU1OTQ5FQIAEhggQUMwMDVERjI2NUZFOTZCMDJGNDA2MTcxNzA0MTk0NTEA	f	\N
5d27eb62-9c07-428c-b1f1-d316878317dd	Um pote é 197 a vista, pode dividir em até 12 vezes de 20,06 no cartão 	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 10:14:03.881	\N	\N	MODEL	sent	text	\N	f	\N
3fbdc9bb-b776-4eb6-a610-f584363ee15b	audio-1765016077602.webm	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 10:14:43.738	https://portfolioalex.com.br/boot-vendas/03914ac9-b2a6-4b04-bf87-763c44ee195d-audio-1765016077602.webm	audio/webm	MODEL	sent	audio	\N	f	\N
c637b26c-9e24-4caf-ab02-11a927e2ca50	Pode	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 04:51:42.438	\N	\N	USER	read	text	wamid.HBgMNTU2MTkxMDc1NDEyFQIAEhggQUNCOTYxNjc1MjU3QTc2MDIxRDEyRUY3MDMyMkUzOEQA	f	\N
0b8dd2ad-b76f-437b-81ac-587247576036	Mas.eu.nao.\nTenho.cartao\nNei.pix	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 10:16:04.827	\N	\N	USER	read	text	wamid.HBgMNTU5MjkxMTU1OTQ5FQIAEhggQUMyMjlGNEMyQkI5QzREOURDRTYxQTgzQkQ3NjBEQzUA	f	\N
83e0add3-bf48-4eea-9050-dedb817e5260	audio-1765016312088.webm	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 10:18:41.547	https://portfolioalex.com.br/boot-vendas/78ea7f04-bbb0-4926-85cd-a211bb5bcb4f-audio-1765016312088.webm	audio/webm	MODEL	sent	audio	\N	f	\N
c83f44a6-d494-4afc-8d12-20b3889b20cf	IMG-20251206-WA0000.jpg	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 10:19:03.529	https://portfolioalex.com.br/boot-vendas/0a9fe163-34f7-46e7-8149-0ac1a2884395-IMG-20251206-WA0000.jpg	image/jpeg	MODEL	sent	image	\N	f	\N
1d4df1fa-a8ee-498b-95eb-1d97e8bada9e	audio-1765016520713.webm	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 10:22:10.597	https://portfolioalex.com.br/boot-vendas/9e5c3beb-de15-49c4-b3cd-036c8376d626-audio-1765016520713.webm	audio/webm	MODEL	sent	audio	\N	f	\N
47a029ed-b74f-42a0-b68d-f643a13cb7cb	video 01.mp4	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 10:49:15.63	https://portfolioalex.com.br/boot-vendas/89f7694b-aa55-4294-bba4-dbd57907137c-video_01.mp4	video/mp4	MODEL	sent	video	\N	f	\N
65820684-aaaf-4099-b3f6-85450a386495	WhatsApp Video 2025-07-19 at 18.53.50.mp4	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 10:51:39.9	https://portfolioalex.com.br/boot-vendas/cbb5889a-1e60-49e3-89c4-9758017cbc70-WhatsApp_Video_2025-07-19_at_18.53.50.mp4	video/mp4	MODEL	sent	video	\N	f	\N
eb916c57-087a-47c3-91ec-d959646e6bab	audio-1765016591830.webm	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 10:23:15.785	https://portfolioalex.com.br/boot-vendas/af3a25c3-b0fc-4e89-a310-78d3ddcc6203-audio-1765016591830.webm	audio/webm	MODEL	sent	audio	\N	f	\N
a512a68f-c93a-49ab-bd65-106dd5807ab1	[audio recebido]	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 08:16:24.112	https://portfolioalex.com.br/boot-vendas/15a3869a-3acf-4653-80d2-7428586b3627-7c2ebf93-a501-446d-8d6b-dbd18d28b549-1765008983683-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUNDNkU1NTg5RTc0RUUxNUIyMDM5QUIzRThBMDk4RTUA	f	\N
8727c0da-c08a-4a9e-942a-c40cdfff69fa	audio-1765017498617.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 10:38:24.874	https://portfolioalex.com.br/boot-vendas/116ab245-51fe-4851-a625-4d9a07400ec2-audio-1765017498617.webm	audio/webm	MODEL	sent	audio	\N	f	\N
fe67fb48-90a3-4837-a8bc-520df4d71d06	audio-1765017583081.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 10:39:49.509	https://portfolioalex.com.br/boot-vendas/e5415c8b-c3de-4164-a8ad-ef4ff9a76b63-audio-1765017583081.webm	audio/webm	MODEL	sent	audio	\N	f	\N
b8cc9946-f8c0-4352-9cff-712630af2ec6	audio-1765017624305.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 10:40:31.998	https://portfolioalex.com.br/boot-vendas/4a7de641-6373-4549-9800-71db27a4ac47-audio-1765017624305.webm	audio/webm	MODEL	sent	audio	\N	f	\N
f2de9f64-dc45-4404-b344-f4a4418ecdfb	audio-1765017682209.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 10:41:27.235	https://portfolioalex.com.br/boot-vendas/9197c833-40e7-49df-b35f-924c0dd7ff12-audio-1765017682209.webm	audio/webm	MODEL	sent	audio	\N	f	\N
a914db37-84a9-418c-9232-14ac2071c3ea	[audio recebido]	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 11:10:00.302	https://portfolioalex.com.br/boot-vendas/f1d19bb2-66d1-456d-aeb9-2d4b75839fd7-7c2ebf93-a501-446d-8d6b-dbd18d28b549-1765019399763-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUNCNTlCQjVDNjc1NjE0NEZGMDdDQUEyNjRDMUEzQUYA	f	\N
0c5c0e3d-d65e-43a2-9c49-d8062233959e	Valores Fogosy.jpg	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 11:16:20.783	https://portfolioalex.com.br/boot-vendas/65f961d9-3d97-4e67-b069-d496bed0c51d-Valores_Fogosy.jpg	image/jpeg	MODEL	sent	image	\N	f	\N
3b5b7890-3124-4c5d-8333-5e9c02905617	audio-1765020247939.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 11:18:59.313	https://portfolioalex.com.br/boot-vendas/96b364a7-8610-436d-84fa-4f8f2c465ad4-audio-1765020247939.webm	audio/webm	MODEL	sent	audio	\N	f	\N
a03b596f-4d54-49e1-a8b7-c37e93f183cf	audio-1765020421779.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 11:21:39.277	https://portfolioalex.com.br/boot-vendas/dcffbb57-aecd-46f2-912d-94f3422d9f01-audio-1765020421779.webm	audio/webm	MODEL	sent	audio	\N	f	\N
8259f5b0-246d-41d1-8c3f-0a93d861e660	audio-1765022426110.webm	691d8647-303a-4460-b261-1134f4b02e5b	2025-12-06 12:00:33.31	https://portfolioalex.com.br/boot-vendas/33c54b06-1a82-41ee-a063-902cda994c05-audio-1765022426110.webm	audio/webm	MODEL	sent	audio	\N	f	\N
f00a577f-094b-44f7-9437-cb64ed697f1f	audio-1765022497238.webm	691d8647-303a-4460-b261-1134f4b02e5b	2025-12-06 12:01:47.389	https://portfolioalex.com.br/boot-vendas/afed0c32-d212-48ab-8d00-22e4f4dcf7d0-audio-1765022497238.webm	audio/webm	MODEL	sent	audio	\N	f	\N
832597d9-6f1a-4e00-9df7-1582be448645	audio-1765022583026.webm	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 12:03:12.071	https://portfolioalex.com.br/boot-vendas/e893e5db-6c06-42bb-a0b4-a993703b7c54-audio-1765022583026.webm	audio/webm	MODEL	sent	audio	\N	f	\N
6298d873-b283-49c6-b469-d4d258e1234d	audio-1765022643232.webm	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-06 12:04:11.57	https://portfolioalex.com.br/boot-vendas/6f26af42-77f0-48b2-88b7-6c1331f00392-audio-1765022643232.webm	audio/webm	MODEL	sent	audio	\N	f	\N
e74b1d47-49fd-4abd-a55a-db51f1285d9c	audio-1765022687758.webm	dddddb05-1f22-4d12-979f-fc6de57a5a28	2025-12-06 12:04:56.508	https://portfolioalex.com.br/boot-vendas/358c46e7-0d19-49bf-84e5-4be6e5feb1df-audio-1765022687758.webm	audio/webm	MODEL	sent	audio	\N	f	\N
7c89dd17-38bf-48a2-9c69-f4045184fa4c	Olá.meu.amor	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 13:13:52.032	\N	\N	USER	read	text	wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUNCRkFFMDEyODcyMDBFRDQ5OTNGNDNBQjNGQ0JFODYA	f	\N
598e3412-b3b2-49d4-a348-289025d54da2	oi	e783acd3-892b-4032-bafd-b0d0807ece93	2026-03-22 03:33:20.819	\N	\N	MODEL	sent	text	\N	f	\N
16f56e88-ed4e-44cd-9aca-539591da0988	oi	e783acd3-892b-4032-bafd-b0d0807ece93	2026-03-22 03:33:42.556	\N	\N	MODEL	sent	text	\N	f	\N
9bdbd9d5-f248-41f1-9c79-0319f2a5ab37	Eu.quero.1.pote.para.eu.retira.no.coreio.pode.se.asim.meu.bem.beijo	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 13:16:25.127	\N	\N	USER	read	text	wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUNEQkI1NjU4RDYwMDQ3ODc4ODEyNzMyNzZCMUQxMUEA	f	\N
c30b5286-3dc2-45d9-a209-0800923ddddd	[audio recebido]	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 13:16:32.489	https://portfolioalex.com.br/boot-vendas/7a9ccead-22c6-45dc-ab5e-e1b04fb76dca-7c2ebf93-a501-446d-8d6b-dbd18d28b549-1765026991998-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUM4REI2MzgwNUE5N0RBOEZBNDhDMDRCMENCRUFCQUUA	f	\N
c8936868-5d02-4d15-af4b-4ff243ab7784	audio-1765032672642.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 14:51:27.612	https://portfolioalex.com.br/boot-vendas/3b0662a1-49b8-4164-a572-67711bac1277-audio-1765032672642.webm	audio/webm	MODEL	sent	audio	\N	f	\N
8c43899e-6fe2-47d0-b25c-366d8f780d2f	[audio recebido]	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 14:57:50.638	https://portfolioalex.com.br/boot-vendas/3d57d6b0-a146-42c1-b2fa-8cdb01d42c39-7c2ebf93-a501-446d-8d6b-dbd18d28b549-1765033070200-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUM3QzRCOEJCMTY0NUE0NzI4RjBDNDRCNkNDN0ZFMjgA	f	\N
c053bf40-9ad1-43e4-a876-1226c6ddfb00	audio-1765033286571.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 15:01:34.432	https://portfolioalex.com.br/boot-vendas/c551cc6e-4961-400e-9b31-e4c1d52a598c-audio-1765033286571.webm	audio/webm	MODEL	sent	audio	\N	f	\N
17c5adef-7ef1-4d11-b271-ff04b216709e	audio-1765033403422.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 15:03:53.681	https://portfolioalex.com.br/boot-vendas/3def83bd-e74c-4f85-a476-c396ac768299-audio-1765033403422.webm	audio/webm	MODEL	sent	audio	\N	f	\N
2e36caeb-2f70-41c9-a63c-69074cfebb9e	audio-1765033609134.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 15:07:02.376	https://portfolioalex.com.br/boot-vendas/00a92351-55f3-4749-a250-030ac3760487-audio-1765033609134.webm	audio/webm	MODEL	sent	audio	\N	f	\N
da391f1b-518a-4a52-b9a8-ce8abf37f72b	[audio recebido]	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 15:07:02.318	https://portfolioalex.com.br/boot-vendas/d53d52bd-c31d-48cc-aafe-335dfa2a6535-7c2ebf93-a501-446d-8d6b-dbd18d28b549-1765033621869-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUM5Q0EyOEU1QTM4MjY3MjkxMDJBODNBMzVCMDFEQUYA	f	\N
96db06c6-b426-4673-8c06-88ff24cfdfc4	Olá! Vi que você tem interesse em Martelo V8.	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:07:44.11	\N	\N	MODEL	sent	text	\N	f	\N
9ed3929c-44a5-48df-a29d-7f8a9f958fa1	Boa tarde meu amigo, é o Alex aqui de novo 	f6b8ac95-1bdb-476d-ac67-eabdfbb3de6f	2025-12-11 18:53:16.194	\N	\N	MODEL	sent	text	\N	f	\N
949f03ca-d539-48db-b99d-b1a0d002036c	O Sr conseguiu ver as informações que te mandei sobre o produto? Ficou alguma dúvida?	f6b8ac95-1bdb-476d-ac67-eabdfbb3de6f	2025-12-11 18:53:47.601	\N	\N	MODEL	sent	text	\N	f	\N
24aaef92-0bec-4487-9ab3-fdb86fc2ecb3	Consigo entregar pro Sr em menos de 48 hrs com o pagamento somente na entrega 100% seguro 	f6b8ac95-1bdb-476d-ac67-eabdfbb3de6f	2025-12-11 18:54:17.608	\N	\N	MODEL	sent	text	\N	f	\N
d2e165a2-cd15-496b-8fe6-c13cd97be8e8	[Áudio]	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:07:59.655	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
cbe39c9e-0bba-4aff-b1f2-1964b741569e	Olá! Vi que você tem interesse em Martelo V8.	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:08:09.705	\N	\N	MODEL	sent	text	\N	f	\N
6eccad12-ca12-4f59-add8-ea6d8efff3e7	[Áudio]	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:08:26.902	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
06e728ff-aa97-4734-809f-efac43240a1e	[Áudio]	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:08:28.02	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
88d2bbdb-1f01-496d-8204-f0ccf5fb9e8f	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:08:38.663	\N	\N	MODEL	sent	text	\N	f	\N
474afddd-15ab-44ad-beee-4380441f190e	[Áudio]	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:08:53.517	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
cec66a6c-3a2f-413a-b43e-360d4d8145c7	audio-1765289306322.webm	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-09 14:09:01.821	https://portfolioalex.com.br/boot-vendas/a1715d3c-119f-48b7-a8e1-1535ae8dbd9d-audio-1765289306322.webm	audio/webm	MODEL	sent	audio	\N	f	\N
e3f9b066-4a59-472f-ab3e-4474d6656a10	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:09:05.285	\N	\N	MODEL	sent	text	\N	f	\N
62380392-a904-40f5-ae2a-e97c96b5c356	audio-1765033738053.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 15:09:24.301	https://portfolioalex.com.br/boot-vendas/5570b699-e7fa-4a68-b9c5-05112663905b-audio-1765033738053.webm	audio/webm	MODEL	sent	audio	\N	f	\N
4918e1d9-53d6-4432-a68d-84e495db1179	[audio recebido]	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 15:08:25.504	https://portfolioalex.com.br/boot-vendas/fe620075-4cb6-47d6-a610-9d2009d9599d-7c2ebf93-a501-446d-8d6b-dbd18d28b549-1765033704105-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUNERUY1RjI0ODU1RkRERDU2RTM2NzQyNThFRDY3NzQA	f	\N
97637e0c-59c5-4690-8142-f811774cdaae	audio-1765033803823.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 15:10:21.134	https://portfolioalex.com.br/boot-vendas/3a572017-b66e-424b-b522-1bc52ddae0f7-audio-1765033803823.webm	audio/webm	MODEL	sent	audio	\N	f	\N
ef25c553-2147-425c-9ca1-406d1f2a6426	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:07:33.054	\N	\N	USER	read	text	wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUM4QUU5QTJFMUEzQTE4QkRBN0U5MzQzQzA1MEY1MDkA	f	\N
59737785-3bae-48dc-9a15-af2b7037dc9a	sim	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:07:58.893	\N	\N	USER	read	text	wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUNCNDQwMjYxQjk5REJGRjJGRDE2M0Y2Q0ZBOTMxODAA	f	\N
bc26a096-2590-4656-b5be-b3a1cb409e22	[audio recebido]	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:10:31.871	https://portfolioalex.com.br/boot-vendas/74daf2a2-6675-4f6f-927c-2459381fc286-32207577-033e-42c8-aef5-1685384701c3-1765033831429-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUNBMDUyNzkwQkMzQzFBODU3OUQ2OUU0NDUxQzE1RjQA	f	\N
e5134c14-4633-4726-95c7-8b7ec2655405	audio-1765033983927.webm	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:13:46.674	https://portfolioalex.com.br/boot-vendas/bd802baa-49c3-49e1-8e2e-68612b669405-audio-1765033983927.webm	audio/webm	MODEL	sent	audio	\N	f	\N
f85e699f-a3c0-4d87-b273-eb00b22dad8a	[audio recebido]	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 15:11:31.313	https://portfolioalex.com.br/boot-vendas/a09179dd-6746-4926-848e-4f1277508cfc-7c2ebf93-a501-446d-8d6b-dbd18d28b549-1765033890768-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUNFREY5OUNDOTFBQjY1MEU1QjEzOTI3NzkzMzA0OTEA	f	\N
8ef5f836-8d2a-41b2-bdf0-491ed8fa141f	[audio recebido]	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:16:13.585	https://portfolioalex.com.br/boot-vendas/28630772-8c27-4432-ad3c-f40db4ae9bde-32207577-033e-42c8-aef5-1685384701c3-1765034173069-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUNGMzFFNzg5RkI5NEE0MjUxMkZGREIxNzg5MzlDMDAA	f	\N
717ec80d-e8af-4b0a-b394-6e375609b1ed	audio-1765034142068.webm	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:16:14.624	https://portfolioalex.com.br/boot-vendas/35d28cb1-6669-4cb1-8e42-f962be600a13-audio-1765034142068.webm	audio/webm	MODEL	sent	audio	\N	f	\N
4af16b3d-071e-489b-b657-d41d413ff6c7	ok	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:17:15.802	\N	\N	USER	read	text	wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUNGQTdGQTE1QjYzNEJCQkYzQUVCRDJFMEJBMjhBQTAA	f	\N
41957463-b231-46fd-8a9c-441f62d15b2e	IMG-20251206-WA0000.jpg	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:22:43.124	https://portfolioalex.com.br/boot-vendas/8775c7ab-8965-4827-94ff-31b2ab444340-IMG-20251206-WA0000.jpg	image/jpeg	MODEL	sent	image	\N	f	\N
77fab065-f344-4d37-8191-3ee9bed254ff	[audio recebido]	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:25:06.573	https://portfolioalex.com.br/boot-vendas/8508f20a-0939-456a-b147-c221c06652e0-32207577-033e-42c8-aef5-1685384701c3-1765034706139-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUM1M0VENkM1Qjg0NTZENjQ2NENEODcwMEM4NjMzNjQA	f	\N
4aa4dbbd-6ad8-4091-b090-5f05fb1af12f	audio-1765035357917.webm	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:36:22.394	https://portfolioalex.com.br/boot-vendas/461c6c0d-9235-4ae6-b115-806de93dce07-audio-1765035357917.webm	audio/webm	MODEL	sent	audio	\N	f	\N
9afbc6cf-416d-47c8-9959-32a66a9edc9c	audio-1765035442280.webm	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:37:35.647	https://portfolioalex.com.br/boot-vendas/db5ebec9-02cf-47ae-916f-890910eea447-audio-1765035442280.webm	audio/webm	MODEL	sent	audio	\N	f	\N
d3eacae2-2d4b-4370-a64a-840c61e6a6ab	Nome completo:\nEndereço completo com o Cep\nCPF	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:39:47.818	\N	\N	MODEL	sent	text	\N	f	\N
15cfa1b6-4e3e-434f-a208-dbb20a78fc79	audio-1765035662575.webm	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 15:41:17.806	https://portfolioalex.com.br/boot-vendas/3a78bc82-2836-43ca-97ae-2f42f42b96cd-audio-1765035662575.webm	audio/webm	MODEL	sent	audio	\N	f	\N
399b13aa-7514-4b51-8456-fdd46b82d491	audio-1765035762381.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 15:43:14.828	https://portfolioalex.com.br/boot-vendas/bfdccf08-88fa-4800-8a57-c303d94030ae-audio-1765035762381.webm	audio/webm	MODEL	sent	audio	\N	f	\N
34e015fc-00bd-4142-8834-c16cf334e242	Nome completo:\nEndereço completo com o Cep\nCPF	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 15:43:59.244	\N	\N	MODEL	sent	text	\N	f	\N
e2af606f-8e06-4f11-9775-344e314be915	audio-1765035938999.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 15:46:01.609	https://portfolioalex.com.br/boot-vendas/aef63c45-56a4-41c4-b897-040770e86467-audio-1765035938999.webm	audio/webm	MODEL	sent	audio	\N	f	\N
90ea5244-7414-4957-8861-1a742bcab2f3	audio-1765036311725.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-06 15:52:16.736	https://portfolioalex.com.br/boot-vendas/ee0af16c-3b0f-4265-9a24-592428ae6468-audio-1765036311725.webm	audio/webm	MODEL	sent	audio	\N	f	\N
22a4cbbc-93c1-4ade-983d-9811135001c9	audio-1765037198762.webm	892a2b5a-73db-42e9-808f-e173cb529183	2025-12-06 16:07:21.895	https://portfolioalex.com.br/boot-vendas/9030c046-6664-4d99-b367-f81ecdacf15e-audio-1765037198762.webm	audio/webm	MODEL	sent	audio	\N	f	\N
09264acb-98d8-4ac1-b63e-a67b8f8d901a	nome: Luis Bernardo da Silva neto \nCPF: 03272949305\ncep: 71540035\nendereço: smln mi trecho 03 núcleo rural jerivá entrada B chácara 110A rua palmeira	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 16:05:01.513	\N	\N	USER	read	text	wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUMwNzZCRTY4QTBDMUQ2ODEwRTY1RjZDMDhBRTJFOTEA	f	\N
a1f7e27f-59dd-4749-b398-40795df47384	audio-1765038396348.webm	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 16:27:09.587	https://portfolioalex.com.br/boot-vendas/04b29228-5c90-4eff-8936-39ecba9f0e9d-audio-1765038396348.webm	audio/webm	MODEL	sent	audio	\N	f	\N
06835924-0501-40e2-9733-b13995c9ed19	audio-1765038396348.webm	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 16:27:49.176	https://portfolioalex.com.br/boot-vendas/2a3a8684-e605-4d5b-948a-750208a5014c-audio-1765038396348.webm	audio/webm	MODEL	sent	audio	\N	f	\N
5d9c8bae-0247-4dcd-ae21-cae31e57bd3f	ok	32207577-033e-42c8-aef5-1685384701c3	2025-12-06 16:29:14.219	\N	\N	USER	read	text	wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUNDQjcwQkIzNUIzRkRBNERFQjlERDdDODg1NjgzQkUA	f	\N
d17f713a-7011-430b-97ef-14d6baa8638d	audio-1765041934705.webm	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 17:25:44.695	https://portfolioalex.com.br/boot-vendas/ff18aaf6-7d6f-4eaf-84ca-528d8f19ed94-audio-1765041934705.webm	audio/webm	MODEL	sent	audio	\N	f	\N
1c46c818-03b1-4e70-9382-5ae37770adf3	audio-1765041968202.webm	d9ca3dd5-5478-4cb8-887e-75572c05f3c7	2025-12-06 17:26:14.483	https://portfolioalex.com.br/boot-vendas/c6bd20d8-91ca-4a14-bd09-b66c47bfaa31-audio-1765041968202.webm	audio/webm	MODEL	sent	audio	\N	f	\N
3eb352d8-f7c1-42cc-9583-6fa1d5d80a79	audio-1765043013832.webm	ccd7b2a5-02df-459f-a15d-7d11d2261247	2025-12-06 17:43:44.942	https://portfolioalex.com.br/boot-vendas/0c9fb817-08c4-4219-8087-02b3fdc46f7c-audio-1765043013832.webm	audio/webm	MODEL	sent	audio	\N	f	\N
8ba1defc-4939-45ad-abf0-633ec1eeacc5	[audio recebido]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-06 18:26:28.411	https://portfolioalex.com.br/boot-vendas/aa738f2f-125f-432a-9287-48511cec8a80-8eab1ee3-4ee6-4005-820e-f5ba9c0252bb-1765045587915-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDRURCQjUwNzdGNzU3RTIyQkI5RjhCRTIyRTAyQUMzAA==	f	\N
30475fe0-7128-48ac-937f-86415265f4db	audio-1765047466121.webm	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-06 18:57:52.087	https://portfolioalex.com.br/boot-vendas/32b5db38-9650-45c0-b268-78d2a6ae982d-audio-1765047466121.webm	audio/webm	MODEL	sent	audio	\N	f	\N
8ac45156-6549-4623-a178-bc9ca30a6a65	[audio recebido]	4add1398-46ef-4b37-9440-571569fdfaf7	2025-12-06 18:35:46.365	https://portfolioalex.com.br/boot-vendas/6af4691d-3409-4d8c-8d3b-170262fd7874-4add1398-46ef-4b37-9440-571569fdfaf7-1765046145890-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU4NTk2NjM2MjQyFQIAEhggQUNERkI0MjU5MTQ1MjI5ODA3MkVDMjQyMTgxNUU3NjAA	f	\N
838edd49-b137-4dba-8111-4d466268d7e5	[audio recebido]	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-06 18:59:05.457	https://portfolioalex.com.br/boot-vendas/ccb36cf3-f369-4f93-812d-dc1ecb943e63-8eab1ee3-4ee6-4005-820e-f5ba9c0252bb-1765047545034-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDNEE4RENCMjY4NkU2QkQ2MkNGMDQ4RTkyNEEyRjZDAA==	f	\N
a42d22ab-a403-43e9-8f49-9a635342fbdd	audio-1765047655339.webm	4add1398-46ef-4b37-9440-571569fdfaf7	2025-12-06 19:01:06.785	https://portfolioalex.com.br/boot-vendas/aee6b6b7-906b-4bce-841e-561ffedafd4d-audio-1765047655339.webm	audio/webm	MODEL	sent	audio	\N	f	\N
0707e551-dbc3-4bf3-9ef8-77eb00e118f0	audio-1765047731037.webm	4add1398-46ef-4b37-9440-571569fdfaf7	2025-12-06 19:02:20.726	https://portfolioalex.com.br/boot-vendas/8a889a34-0c42-4b90-9782-c6242d440513-audio-1765047731037.webm	audio/webm	MODEL	sent	audio	\N	f	\N
a26b04d6-145f-4a52-a413-4e10fc3ea681	audio-1765047815127.webm	4add1398-46ef-4b37-9440-571569fdfaf7	2025-12-06 19:03:45.266	https://portfolioalex.com.br/boot-vendas/05f18120-6369-49c4-bff9-c76936ad6fa7-audio-1765047815127.webm	audio/webm	MODEL	sent	audio	\N	f	\N
857ca2cb-aa46-46be-85f6-d184edf1a26d	audio-1765047882634.webm	4add1398-46ef-4b37-9440-571569fdfaf7	2025-12-06 19:04:54.762	https://portfolioalex.com.br/boot-vendas/3ef29835-f120-49f8-bad7-ea2ab074878f-audio-1765047882634.webm	audio/webm	MODEL	sent	audio	\N	f	\N
1d04840a-b24b-42a3-a32d-9f3698c68769	Olá! Vi que você tem interesse em Martelo V8.	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-06 19:51:17.801	\N	\N	MODEL	sent	text	\N	f	\N
fbcf2969-b78e-48d7-b2e6-afd58f9fcd1c	[Áudio]	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-06 19:51:33.122	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
93cb9437-30e6-4b92-9dfe-3f6376ec5b14	[Áudio]	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-06 19:51:58.558	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
1139afbb-bb17-460e-8f3c-72b65ed5a554	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-06 19:52:10.246	\N	\N	MODEL	sent	text	\N	f	\N
e3d6a36e-a7bb-40d1-9675-0555e3431f8e	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-06 19:51:06.673	\N	\N	USER	read	text	wamid.HBgMNTU1NTkxMjQ1NjIyFQIAEhggQUM4RTlFMEE1M0YwRjI0RkRBNkQxQjMyMUVEMzQwMzAA	f	\N
89e969d9-8018-4ad6-bde3-f706ea9e1a27	WhatsApp Video 2025-07-19 at 14.31.49.mp4	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-06 20:25:59.64	https://portfolioalex.com.br/boot-vendas/eea4b8d7-782e-45aa-9770-51656bed58aa-WhatsApp_Video_2025-07-19_at_14.31.49.mp4	video/mp4	MODEL	sent	video	\N	f	\N
4451cbbc-17bb-4fc0-9b6f-eb71f1fc3705	WhatsApp Video 2025-07-19 at 18.53.50.mp4	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-06 20:27:58.347	https://portfolioalex.com.br/boot-vendas/2ab1996f-4251-47fd-91d6-3845050f5fba-WhatsApp_Video_2025-07-19_at_18.53.50.mp4	video/mp4	MODEL	sent	video	\N	f	\N
6fc71182-335d-448f-984f-3a3a80205196	audio-1765052962315.webm	8eab1ee3-4ee6-4005-820e-f5ba9c0252bb	2025-12-06 20:29:32.735	https://portfolioalex.com.br/boot-vendas/a5c8112d-1445-4342-83f6-0fefd78e4741-audio-1765052962315.webm	audio/webm	MODEL	sent	audio	\N	f	\N
4a933637-20cb-421d-86dd-5171e9d0eae2	audio-1765053307715.webm	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-06 20:35:26.697	https://portfolioalex.com.br/boot-vendas/360a40de-5fd3-45f7-b6b0-8fce0b172fbe-audio-1765053307715.webm	audio/webm	MODEL	sent	audio	\N	f	\N
d7f87ae9-3475-40d8-aeaf-98400d7741b2	audio-1765053529359.webm	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-06 20:39:19.283	https://portfolioalex.com.br/boot-vendas/a21146eb-3891-4f1b-8a71-c4388099e5e3-audio-1765053529359.webm	audio/webm	MODEL	sent	audio	\N	f	\N
76a6ed50-82d6-4671-ad03-0bf2324e7805	audio-1765053644829.webm	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-06 20:41:19.659	https://portfolioalex.com.br/boot-vendas/c850941e-70c9-4323-b820-3946a9e1e62e-audio-1765053644829.webm	audio/webm	MODEL	sent	audio	\N	f	\N
a6c8fd08-8e38-42d9-9113-b1baf8a17da0	Olá! Vi que você tem interesse em Martelo V8.	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 00:25:18.423	\N	\N	MODEL	sent	text	\N	f	\N
ccc2d7d7-033e-4964-ac22-65f6d3a4e8c6	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 00:25:06.861	\N	\N	USER	read	text	wamid.HBgMNTU2NDgxMTMwNDYxFQIAEhggQUM1NzI1RTA1NEQ4QUNEOUJGREU1MjQxOTg3NTZFRjcA	f	\N
b54a7b29-ffe6-4728-9275-433b2159470b	[Áudio]	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 00:25:36.303	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
43443821-2d8c-4d63-b91c-240b5f4fcc64	[Áudio]	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 00:26:04.384	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
59e6481b-18ff-4fde-9912-de809b79d089	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 00:26:16.012	\N	\N	MODEL	sent	text	\N	f	\N
edebb5b3-83bc-41d1-a4df-e90c1a8c5a0c	[audio recebido]	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 00:28:21.792	https://portfolioalex.com.br/boot-vendas/474a4735-a05f-46ec-b35e-0ba860a7138d-4ea18138-664b-4692-aad5-b1e98aa28081-1765067301359-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU2NDgxMTMwNDYxFQIAEhggQUNFOUI3OEIzQzg1QUU2NkNFODM0M0UwMjAxQkMxRTkA	f	\N
6bda09b4-0e77-47ed-a024-ec787668bbb9	audio-1765067526445.webm	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 00:32:17.573	https://portfolioalex.com.br/boot-vendas/8499447a-12fd-434f-b3b1-219b9b4e9790-audio-1765067526445.webm	audio/webm	MODEL	sent	audio	\N	f	\N
40317446-da3c-4927-9130-d345ca2279c7	audio-1765067553235.webm	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 00:32:37.257	https://portfolioalex.com.br/boot-vendas/c6cd2e8b-8e18-4ba0-9137-1255219ecfb4-audio-1765067553235.webm	audio/webm	MODEL	sent	audio	\N	f	\N
1453a438-12bb-4619-b3ec-17c757ae4418	audio-1765067638068.webm	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 00:34:11.538	https://portfolioalex.com.br/boot-vendas/e86a2ec9-6a48-45b1-8028-9cc995062f56-audio-1765067638068.webm	audio/webm	MODEL	sent	audio	\N	f	\N
8a26b06c-6df3-45dc-abde-3b4e0b9f2edd	[audio recebido]	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 00:34:39.512	https://portfolioalex.com.br/boot-vendas/ddfd3b76-e810-41d5-986c-30de89fa024a-4ea18138-664b-4692-aad5-b1e98aa28081-1765067679115-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU2NDgxMTMwNDYxFQIAEhggQUMyRDdGNkU3M0VBRTI4MDEyNzE2OTVENkU0NjE5NjYA	f	\N
8b660b12-c4ce-450f-ab9c-eec16c54a986	audio-1765067710381.webm	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 00:35:23.198	https://portfolioalex.com.br/boot-vendas/1d46edb6-d84e-4e9b-a495-1a402e11f94a-audio-1765067710381.webm	audio/webm	MODEL	sent	audio	\N	f	\N
b56970b7-2289-4563-beb3-d22224e6ce14	IMG-20251206-WA0000.jpg	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 00:36:06.698	https://portfolioalex.com.br/boot-vendas/cd81bef6-c66d-4a9a-9ca4-82c842268bfd-IMG-20251206-WA0000.jpg	image/jpeg	MODEL	sent	image	\N	f	\N
7ee735ab-f0cd-4a29-9b84-2ed7d3138626	audio-1765067848286.webm	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 00:37:42.234	https://portfolioalex.com.br/boot-vendas/7bbe6133-800b-43ab-9dbe-cab07c302bfc-audio-1765067848286.webm	audio/webm	MODEL	sent	audio	\N	f	\N
ad1ee347-ed01-4b0f-9239-240f123175df	audio-1765067911380.webm	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 00:38:41.279	https://portfolioalex.com.br/boot-vendas/d1e82243-78ef-40b5-964f-c822e485c247-audio-1765067911380.webm	audio/webm	MODEL	sent	audio	\N	f	\N
303a95e9-06a5-41aa-b0bc-93a700284cbb	Ficou alguma dúvida? 	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 00:51:41.803	\N	\N	MODEL	sent	text	\N	f	\N
621699b0-11c8-4da7-9a58-905cd4e2d5e8	[audio recebido]	772b5ae4-0de8-4dcb-8a75-0d6328bccb23	2025-12-07 00:51:42.246	https://portfolioalex.com.br/boot-vendas/880363a5-37ca-4070-9c35-aa994fd1af75-772b5ae4-0de8-4dcb-8a75-0d6328bccb23-1765068701824-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU1MTk3MTAzNjU4FQIAEhggQUM4NTcxM0UyQkRBODBEQjFGNTEwMjI1RTVEQjFFMkIA	f	\N
10e0e6df-24a6-4765-9cc2-3251a8d6e93f	Oi	772b5ae4-0de8-4dcb-8a75-0d6328bccb23	2025-12-07 00:53:46.094	\N	\N	USER	read	text	wamid.HBgMNTU1MTk3MTAzNjU4FQIAEhggQUMzOERDOTcwMUQ5MTE1N0Y0RDUxQjREQTlGNDQ0MjMA	f	\N
ce611b62-1bff-41f4-a479-a6858b76cdb1	audio-1765068868855.webm	772b5ae4-0de8-4dcb-8a75-0d6328bccb23	2025-12-07 00:54:33.429	https://portfolioalex.com.br/boot-vendas/fff378b6-a66c-45dd-85e6-e3d4a1a890bd-audio-1765068868855.webm	audio/webm	MODEL	sent	audio	\N	f	\N
a7d0f633-dee3-470f-b225-ef86b4b1a640	audio-1765068885141.webm	772b5ae4-0de8-4dcb-8a75-0d6328bccb23	2025-12-07 00:54:49.268	https://portfolioalex.com.br/boot-vendas/7e3bf690-3083-49ec-995e-4f248eee6023-audio-1765068885141.webm	audio/webm	MODEL	sent	audio	\N	f	\N
79ab749f-fb45-4c7e-9da8-5087c984c919	audio-1765068938842.webm	772b5ae4-0de8-4dcb-8a75-0d6328bccb23	2025-12-07 00:55:49.39	https://portfolioalex.com.br/boot-vendas/bf5d7966-dbec-4355-a58c-3e5925cb2a91-audio-1765068938842.webm	audio/webm	MODEL	sent	audio	\N	f	\N
14af8bb7-74c4-4959-8b2c-16b48cc27fb4	audio-1765069014376.webm	772b5ae4-0de8-4dcb-8a75-0d6328bccb23	2025-12-07 00:57:07.592	https://portfolioalex.com.br/boot-vendas/7377b19f-0a90-4c10-8a41-d3381b90e05b-audio-1765069014376.webm	audio/webm	MODEL	sent	audio	\N	f	\N
2923462e-a26d-4a9e-919b-3bdd11d2a646	audio-1765069102370.webm	772b5ae4-0de8-4dcb-8a75-0d6328bccb23	2025-12-07 00:58:35.785	https://portfolioalex.com.br/boot-vendas/ce1c3dd8-278a-489e-bffd-d5bc52c43cd7-audio-1765069102370.webm	audio/webm	MODEL	sent	audio	\N	f	\N
ffd84a86-7c66-46f0-905e-03ef271142b1	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n\n👉 *Ou é a disfunção erétil, quando o\n “amigão” não levanta ou não mantém firmeza?*	772b5ae4-0de8-4dcb-8a75-0d6328bccb23	2025-12-07 01:00:32.591	\N	\N	MODEL	sent	text	\N	f	\N
7fc1793c-511a-44d1-9a2f-9357a8da8bc3	Olá! Vi que você tem interesse em Martelo V8.	48e82c4d-4616-4f3f-a858-42c02e993def	2025-12-07 06:15:39.455	\N	\N	MODEL	sent	text	\N	f	\N
b1fad63f-d26f-483a-b7f3-9afe5eff5d23	[Áudio]	48e82c4d-4616-4f3f-a858-42c02e993def	2025-12-07 06:15:56.153	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
b70bc8d5-b13c-4740-908b-23a6f6d394e3	Olá! Vi que você tem interesse em Martelo V8.	48e82c4d-4616-4f3f-a858-42c02e993def	2025-12-07 06:16:01.849	\N	\N	MODEL	sent	text	\N	f	\N
8b08cb66-a2e4-4a7d-aa96-4486315e01bd	[Áudio]	48e82c4d-4616-4f3f-a858-42c02e993def	2025-12-07 06:16:17.367	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
d8ad15de-3659-454b-b58d-2fff33c067a3	[Áudio]	48e82c4d-4616-4f3f-a858-42c02e993def	2025-12-07 06:16:21.623	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
66c04d56-bb91-4a5b-8233-fbd7862cecac	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	48e82c4d-4616-4f3f-a858-42c02e993def	2025-12-07 06:16:33.474	\N	\N	MODEL	sent	text	\N	f	\N
b0c2f892-7b2a-4244-a21c-6c5a06fda0d5	[Áudio]	48e82c4d-4616-4f3f-a858-42c02e993def	2025-12-07 06:16:43.173	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
37ef2412-9f33-44b8-91fc-88d1620857bf	audio-1765289306322.webm	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-09 14:09:06.361	https://portfolioalex.com.br/boot-vendas/3010c04d-3933-4792-84bf-d88d6e004eeb-audio-1765289306322.webm	audio/webm	MODEL	sent	audio	\N	f	\N
1514a77c-c8c1-4cd7-8345-189b6a62870d	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	48e82c4d-4616-4f3f-a858-42c02e993def	2025-12-07 06:16:55.05	\N	\N	MODEL	sent	text	\N	f	\N
da9eec5e-242c-49aa-bc8a-efd79cf65986	Olá! Vi que você tem interesse em Martelo V8.	7911f2d9-b11b-4965-adc6-6dd58ae64cbc	2025-12-07 13:15:26.218	\N	\N	MODEL	sent	text	\N	f	\N
c045444d-6e88-4270-8e60-f2d2b33fdfda	[Áudio]	7911f2d9-b11b-4965-adc6-6dd58ae64cbc	2025-12-07 13:15:42.237	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
ddb4e8bc-7863-432c-acf9-64dec5b45f70	[Áudio]	7911f2d9-b11b-4965-adc6-6dd58ae64cbc	2025-12-07 13:16:08.05	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
efebfcba-4854-4bb0-8ccc-13ac66387111	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	7911f2d9-b11b-4965-adc6-6dd58ae64cbc	2025-12-07 13:16:19.92	\N	\N	MODEL	sent	text	\N	f	\N
817fc904-0c34-40aa-889f-f8a33afae806	Oi	772b5ae4-0de8-4dcb-8a75-0d6328bccb23	2025-12-07 11:31:12.937	\N	\N	USER	read	text	wamid.HBgMNTU1MTk3MTAzNjU4FQIAEhggQUM3Q0VCM0MwNTFCQTQwNzJGQzEyQkEwMUJBQ0EzODYA	f	\N
3bdc4dff-5c36-4529-9c05-d31a3ee74555	Oi, bom dia, tudo bem ?	772b5ae4-0de8-4dcb-8a75-0d6328bccb23	2025-12-07 13:37:43.582	\N	\N	MODEL	sent	text	\N	f	\N
d59cc602-4d16-4859-95c0-5311974f91a4	Estou aqui pra te ajudar, qual a sua dúvida? Me conta o que está acontecendo para que eu possa te indicar o tratamento perfeito para resolve de vez seu problema sem precisar tomar mais nada depois para ter uma ereção forte e durar muito na cama 	772b5ae4-0de8-4dcb-8a75-0d6328bccb23	2025-12-07 13:39:44.676	\N	\N	MODEL	sent	text	\N	f	\N
5a89058c-68c8-4f83-b8a2-8a8f62a2161a	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	7911f2d9-b11b-4965-adc6-6dd58ae64cbc	2025-12-07 13:15:14.527	\N	\N	USER	read	text	wamid.HBgMNTUzMTk1MzkwNTU0FQIAEhggQUM1REQ3NEVGNzFCOTVDRDA0MUQ5OEI0MkMzODEyNEUA	f	\N
b4f5d17d-b79b-4962-8ee2-5a5fff44a9ce	[Template: lembrete_clinica10]	bcf3ee50-8ce3-4e1b-a72e-522ed55167eb	2026-03-12 13:28:20.727	\N	\N	MODEL	sent	template	\N	t	lembrete_clinica10
cd70e910-5ef0-4f57-a899-c2e04d889c72	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	48e82c4d-4616-4f3f-a858-42c02e993def	2025-12-07 06:15:27.649	\N	\N	USER	read	text	wamid.HBgNNTUxMTk5NjY3ODg2NRUCABIYIEFDOENDRDBEQ0M4MURCRUI2QkNFQ0Y0MjYzNTZDOUQzAA==	f	\N
960145e1-30a5-4f3f-8579-2cc14f37e2fd	tem video??	48e82c4d-4616-4f3f-a858-42c02e993def	2025-12-07 06:15:50.435	\N	\N	USER	read	text	wamid.HBgNNTUxMTk5NjY3ODg2NRUCABIYIEFDNUQxQ0ZGMDI1QUZGQjA1MzJGQUUyMzc3NjIxNDYxAA==	f	\N
d0eac1a2-e832-4ee7-99ec-1a595ce6c97e	Olá! Vi que você tem interesse em Martelo V8.	f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	2025-12-07 13:51:10.247	\N	\N	MODEL	sent	text	\N	f	\N
fb55d51a-b59b-439b-837b-5f6e0bb17d75	[Áudio]	f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	2025-12-07 13:51:25.7	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
eec76b79-258b-4f00-b554-2521b6b6a27c	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	2025-12-07 13:50:59.241	\N	\N	USER	read	text	wamid.HBgMNTU4ODg4OTM2MTY1FQIAEhggQUNBNzhDNDJERTNEMzNGQ0Y1ODc3NUQ1NzRFRDg0NUMA	f	\N
f92412f8-9079-4b97-8223-181111293efc	[Áudio]	f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	2025-12-07 13:51:51.212	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
8eebbff7-b91f-4acb-a352-0b49fb75d6db	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	2025-12-07 13:52:03.085	\N	\N	MODEL	sent	text	\N	f	\N
1ea4d2e8-a59c-4537-ad5b-0af58dc67659	Olá! Vi que você tem interesse em Martelo V8.	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 14:25:19.19	\N	\N	MODEL	sent	text	\N	f	\N
61b790f3-6b8b-4516-bdb4-3dc6499a8d2f	[Áudio]	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 14:25:34.929	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
49e8f264-9547-41d7-8406-8cbd8b81763e	[Áudio]	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 14:26:00.381	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
2de429bf-027d-4faf-a0b5-bfc07b3fd072	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 14:26:12.105	\N	\N	MODEL	sent	text	\N	f	\N
88011aaf-7812-42d6-b55f-3bd4e8aa8c8b	Temos vídeos sim, já vou te enviar, mas antes deixa te falar uma coisa importante 	48e82c4d-4616-4f3f-a858-42c02e993def	2025-12-07 15:05:59.308	\N	\N	MODEL	sent	text	\N	f	\N
34a2765d-9fed-439e-8744-f362d2f8803b	O Martelo V8 é 100% natural, não tem nada a ver com Viagra, Tadalafila ou genérico de farmácia.\nÉ aprovado pela ANVISA e foi desenvolvido pra tratar a causa do problema com total segurança.\nSe você tem pressão alta, diabetes ou toma medicamentos controlados, pode ficar tranquilo que pode usar.\nE como eu já falei, com o uso contínuo também ajuda a engrossar e aumentar o tamanho do pênis, porque ele melhora a circulação na raiz do problema.\nEu já atendi homens de 30 até mais de 70, 80 anos todos com resultados reais.\nDá uma olhada nos depoimentos que vou te mandar aqui abaixo.\n	48e82c4d-4616-4f3f-a858-42c02e993def	2025-12-07 15:06:36.898	\N	\N	MODEL	sent	text	\N	f	\N
478a36eb-fb4f-4e6e-9073-9dfbadc4a065	WhatsApp Video 2025-07-19 at 14.31.49.mp4	48e82c4d-4616-4f3f-a858-42c02e993def	2025-12-07 15:06:57.045	https://portfolioalex.com.br/boot-vendas/34c9adf3-aa5a-4297-8252-9f679a4ce068-WhatsApp_Video_2025-07-19_at_14.31.49.mp4	video/mp4	MODEL	sent	video	\N	f	\N
b983688e-499a-4925-8900-cf99eeff64db	Gozar antes da hora é mais comum do que você imagina, mas tem solução.	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 15:07:21.524	\N	\N	MODEL	sent	text	\N	f	\N
e7670dfa-d7da-4a1b-9752-6ab0fde2bff7	WhatsApp Video 2025-07-19 at 18.53.50.mp4	48e82c4d-4616-4f3f-a858-42c02e993def	2025-12-07 15:07:31.894	https://portfolioalex.com.br/boot-vendas/5518eb61-dda1-4c7f-979b-b70edb511245-WhatsApp_Video_2025-07-19_at_18.53.50.mp4	video/mp4	MODEL	sent	video	\N	f	\N
36ded5da-eba2-43eb-9475-0803c6823377	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 14:25:07.949	\N	\N	USER	read	text	wamid.HBgNNTUxMTk0NDQwMjgwMRUCABIYIEFDM0UxNkUwNjk5ODVGMDRGRDIwOThBQTFGOURBREJBAA==	f	\N
3aa70d8a-38c6-4190-8369-9cc068ad5b11	Ejaculação precoce e falta de ereção	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 15:07:08.708	\N	\N	USER	read	text	wamid.HBgNNTUxMTk0NDQwMjgwMRUCABIYIEFDMzc2MkFDQzY3OTM3RTk4ODIzQjYwRUI4NzlGNDMxAA==	f	\N
3742651d-dc97-44fe-b27d-ce6aa528443c	[Áudio]	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 15:07:41.08	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2003%20fluxo%20V8.opus?alt=media&token=067cdcfd-2be5-49aa-96cf-39da320b1caf	\N	MODEL	sent	audio	\N	f	\N
fe9891e3-1257-4769-b04b-e710a47ae259	[Áudio]	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 15:08:04.202	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2004%20fluxo%20V8.opus?alt=media&token=7d2d96bf-8b75-4523-b8bb-e22451c08aff	\N	MODEL	sent	audio	\N	f	\N
fa38bc67-b81b-493a-8c48-4d663d9ac34a	[Áudio]	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 15:08:18.799	https://console.firebase.google.com/u/0/project/projeto-boot-crm-n8n/storage/projeto-boot-crm-n8n.firebasestorage.app/files?hl=pt-br	\N	MODEL	sent	audio	\N	f	\N
1a96076c-821c-4e43-bfc7-ac1a24af2971	[Áudio]	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 15:08:35.577	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2006%20fluxo%20V8.opus?alt=media&token=8a8a5873-62c4-4028-b438-df8bf24456b2	\N	MODEL	sent	audio	\N	f	\N
ad82767f-ce89-4016-ac4d-5551a228c077	Pode sim	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 15:15:16.732	\N	\N	USER	read	text	wamid.HBgNNTUxMTk0NDQwMjgwMRUCABIYIEFDRjVGNjdCRUREMkUzRjMyRkZFNkNBRjUzN0EzRTVEAA==	f	\N
692ccd73-7538-4211-a584-20dff370035c	Quais os valores e como funciona a entrega	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 15:22:51.043	\N	\N	USER	read	text	wamid.HBgNNTUxMTk0NDQwMjgwMRUCABIYIEFDRUJCMjAxNTZFQUFBNjJCOUVEM0M4NjE4NTVGQTEyAA==	f	\N
ca474dd5-7082-4906-b812-eee75a278c1f	audio-1765120958679.webm	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 15:22:56.662	https://portfolioalex.com.br/boot-vendas/3eb87942-65a8-484c-bddc-723a99e22870-audio-1765120958679.webm	audio/webm	MODEL	sent	audio	\N	f	\N
239e1c4d-6782-4839-a3fc-79f4da73a666	IMG-20251206-WA0000.jpg	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 15:23:10.54	https://portfolioalex.com.br/boot-vendas/6e7e2ad7-e516-43c3-962f-ebd542448203-IMG-20251206-WA0000.jpg	image/jpeg	MODEL	sent	image	\N	f	\N
a9440cd4-6ad1-4653-9e66-646539ae1c1a	audio-1765121024150.webm	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 15:23:52.454	https://portfolioalex.com.br/boot-vendas/b90e67fa-b480-43a8-b45e-0edfbcf38bd9-audio-1765121024150.webm	audio/webm	MODEL	sent	audio	\N	f	\N
4aa9d789-3f17-4d1a-8569-f9a7a89d6f39	audio-1765121136870.webm	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 15:25:42.102	https://portfolioalex.com.br/boot-vendas/d6e9dd5a-fdaa-4936-b701-5e0eefde76dc-audio-1765121136870.webm	audio/webm	MODEL	sent	audio	\N	f	\N
7e1dcc9c-aad9-4c2a-af5b-f607c06cd623	[audio recebido]	f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	2025-12-07 13:54:33.127	https://portfolioalex.com.br/boot-vendas/6107e742-d3f8-41eb-99fb-06168bf9128b-f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf-1765115672517-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU4ODg4OTM2MTY1FQIAEhggQUMxOTgxRURGM0Q5MDBCNzY2MTRENjM3NjAwODM5OTAA	f	\N
b948cd80-6b58-4bc2-8a4f-40dc8c045921	audio-1765121344386.webm	f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	2025-12-07 15:29:26.829	https://portfolioalex.com.br/boot-vendas/1192fc8a-42da-4404-8830-bb2d70facf36-audio-1765121344386.webm	audio/webm	MODEL	sent	audio	\N	f	\N
e8174de3-fdf7-4ab4-bffb-bdda600127a2	00.png	f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	2025-12-07 15:31:02.145	https://portfolioalex.com.br/boot-vendas/4cfb3b46-9237-49bc-a322-48c28ff2e68b-00.png	image/png	MODEL	sent	image	\N	f	\N
904159ec-3d85-4fcf-8b66-991a1abf1ce5	WhatsApp Video 2025-07-19 at 14.31.49.mp4	f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	2025-12-07 15:31:16.119	https://portfolioalex.com.br/boot-vendas/97033c1b-13b0-4f8f-953c-769e477b1ab6-WhatsApp_Video_2025-07-19_at_14.31.49.mp4	video/mp4	MODEL	sent	video	\N	f	\N
a3c20a48-6b22-41de-ba19-1b6d1099eced	WhatsApp Video 2025-07-19 at 18.53.50.mp4	f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	2025-12-07 15:31:28.544	https://portfolioalex.com.br/boot-vendas/b6b5e53a-a53a-465d-98b0-5961d2f3e45b-WhatsApp_Video_2025-07-19_at_18.53.50.mp4	video/mp4	MODEL	sent	video	\N	f	\N
6944d7b7-2a84-48ad-b217-614e06d05872	audio-1765121555847.webm	f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	2025-12-07 15:32:49.749	https://portfolioalex.com.br/boot-vendas/96aae481-80f4-418b-a483-a2f7dbda679d-audio-1765121555847.webm	audio/webm	MODEL	sent	audio	\N	f	\N
59ae0bb5-5aae-40fa-8201-7391f5ee7f01	Olá! Vi que você tem interesse em Martelo V8.	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:27:10.9	\N	\N	MODEL	sent	text	\N	f	\N
61823522-05ee-4120-8942-dd178c034fe6	[Áudio]	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:27:27.746	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
abd67135-9023-4a24-80d4-58c9b6438d38	[Áudio]	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:27:53.312	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
dd33518c-b41a-47d8-ba45-25c776b6582e	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:28:05.014	\N	\N	MODEL	sent	text	\N	f	\N
e4c6bb7b-73b5-4fc8-83cd-107f49166441	Quando os dois problemas acontecem juntos, a frustração é dobrada. Mas o tratamento resolve ambos.	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:29:07.641	\N	\N	MODEL	sent	text	\N	f	\N
297c6d0d-485b-44c0-bd2d-dba5a223213b	[Áudio]	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:29:26.337	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2003%20fluxo%20V8.opus?alt=media&token=067cdcfd-2be5-49aa-96cf-39da320b1caf	\N	MODEL	sent	audio	\N	f	\N
12fc9560-f36b-4ddb-bea4-fc6fcd81c67a	[Áudio]	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:29:45.98	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2004%20fluxo%20V8.opus?alt=media&token=7d2d96bf-8b75-4523-b8bb-e22451c08aff	\N	MODEL	sent	audio	\N	f	\N
af7b21a5-f638-4bab-a8d6-6de658f46db6	[Áudio]	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:29:59.911	https://console.firebase.google.com/u/0/project/projeto-boot-crm-n8n/storage/projeto-boot-crm-n8n.firebasestorage.app/files?hl=pt-br	\N	MODEL	sent	audio	\N	f	\N
ce9ff46b-9e61-4d0d-9285-4d03a66e1a3f	[Áudio]	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:30:16.029	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2006%20fluxo%20V8.opus?alt=media&token=8a8a5873-62c4-4028-b438-df8bf24456b2	\N	MODEL	sent	audio	\N	f	\N
87a443a3-e195-440d-8bcc-83af1f79818e	[Áudio]	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:31:59.265	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2007%20fluxo%20V8%20fechamento.opus?alt=media&token=dda1d767-9e8f-4d02-a253-f316123888fd	\N	MODEL	sent	audio	\N	f	\N
6f8d689f-6df7-476f-8b0a-b289d7b20c54	[Imagem]	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:32:18.913	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/Pre%C3%A7o%20com%20dois%20potes%20inicial.png?alt=media&token=1a5c86b4-8782-4057-890f-74eca39a7cc3	\N	MODEL	sent	image	\N	f	\N
4e0ae9e4-82c4-4348-99e5-facb1cc1033d	[Áudio]	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:32:37.221	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2008%20fluxo%20V8.opus?alt=media&token=78dadf14-f8a0-4b1d-84ea-a451a5a8a515	\N	MODEL	sent	audio	\N	f	\N
f361c327-74a9-49f2-861b-269a43212fe1	Pode escolher um dos 2 kits acima. Qual você prefere para resolver seu problema de vez?	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:32:42.878	\N	\N	MODEL	sent	text	\N	f	\N
4580dd6b-0b66-4010-a175-c19fc74b5eac	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:26:59.441	\N	\N	USER	read	text	wamid.HBgMNTU3MTg2NjUwNzYwFQIAEhggQUMwREJGNDA0NkU5RUU3MTQzMkE3OTlGOTI4QkIzNzIA	f	\N
f9c5aec1-295e-45b2-b1ea-957d1d816501	As duas coisas	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:28:54.791	\N	\N	USER	read	text	wamid.HBgMNTU3MTg2NjUwNzYwFQIAEhggQUM2NTRFRkVDREJBRkREQzM4RjZFRkU0NjQyQUI1RTQA	f	\N
6553d219-aa26-48c4-b5f0-53fc1aa5a712	mim chamo Manoel	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:29:26.54	\N	\N	USER	read	text	wamid.HBgMNTU3MTg2NjUwNzYwFQIAEhggQUMwMjMzQ0Q4QTYxNEE2QTVDMTgxNDI4MkIyMzMyOTQA	f	\N
d11547a1-7cb0-42a5-a5eb-01da2f240c0b	Pode mandar os valores sim	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:31:27.723	\N	\N	USER	read	text	wamid.HBgMNTU3MTg2NjUwNzYwFQIAEhggQUM3NThGNjMyRDkxRjk1NzVBOTE1NUZERUVERjJFM0YA	f	\N
78b46eff-e79a-4933-9517-10f2931c8e1b	audio-1765132778696.webm	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:39:42.462	https://portfolioalex.com.br/boot-vendas/9a0d01cb-98cb-4447-a07b-0c6542f8dd59-audio-1765132778696.webm	audio/webm	MODEL	sent	audio	\N	f	\N
80d6e16e-515c-4e40-9f67-64e6977609df	[audio recebido]	f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	2025-12-07 17:21:44.734	https://portfolioalex.com.br/boot-vendas/4aba7d6e-c253-42f0-a901-7740fd8acf54-f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf-1765128104238-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU4ODg4OTM2MTY1FQIAEhggQUM2RTZGMUNBRDRCQjY1ODJDRjQwMDJFQjVEQzc1RUUA	f	\N
4e2f74e0-8980-4534-92ce-f93c1dce7f8b	Olhe se o pagamento é na entrega não passou a Ávila tenha cuidado	cd902520-e181-474a-8668-42c4f417a021	2025-12-07 18:39:55.241	\N	\N	USER	read	text	wamid.HBgMNTU4Nzk4MTA4MjY0FQIAEhggQUM0QzEyMjlBODRDNjY2MzUyOEFDQ0Q0OTkzQkUxQjMA	f	\N
bf386c20-0eae-4d61-9c1f-e65dc470ac36	[audio recebido]	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:40:44.597	https://portfolioalex.com.br/boot-vendas/de5be03f-3cf3-42b4-a227-54e02699c0b7-5cc0348c-8e52-4824-b543-2188ec6ea35e-1765132844153-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU3MTg2NjUwNzYwFQIAEhggQUM2MDczQUQyNTNFQzMyRTU5QkJBNjFCM0FFOTA0NUQA	f	\N
c0d31f8e-8f7f-40fb-9733-b29b9571fc08	audio-1765132979931.webm	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-07 18:43:15.627	https://portfolioalex.com.br/boot-vendas/52bf5128-ec8d-403b-8098-41a007ae14de-audio-1765132979931.webm	audio/webm	MODEL	sent	audio	\N	f	\N
08028437-1fff-4667-8a0f-92c7d79c2416	PreÃ§o com dois potes inicial.png	f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	2025-12-07 18:45:09.945	https://portfolioalex.com.br/boot-vendas/45ffb2a8-a3f4-4bf4-8653-2331088d20f7-PreÃ§o_com_dois_potes_inicial.png	image/png	MODEL	sent	image	\N	f	\N
99157812-f2c3-45dc-999f-b5bd3c4237d7	audio-1765133194949.webm	f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	2025-12-07 18:46:47.822	https://portfolioalex.com.br/boot-vendas/a656b969-8c61-4b82-b757-e3f965039a60-audio-1765133194949.webm	audio/webm	MODEL	sent	audio	\N	f	\N
1216f24a-dcbc-4f43-8b38-ce0a34781abd	audio-1765133281814.webm	f5e2cbb5-91ae-4eb1-804d-8a4f41b8d1cf	2025-12-07 18:48:17.51	https://portfolioalex.com.br/boot-vendas/ac12346e-7f7a-47ba-a673-1e815d3b90e9-audio-1765133281814.webm	audio/webm	MODEL	sent	audio	\N	f	\N
e8a38cab-9867-4711-8119-ad2dcc8b6720	audio-1765133452426.webm	037dff0e-2a79-4904-864f-ccdb00782e87	2025-12-07 18:51:10.547	https://portfolioalex.com.br/boot-vendas/c2ab4866-2764-48ba-97fb-eed45b102ca8-audio-1765133452426.webm	audio/webm	MODEL	sent	audio	\N	f	\N
2ded9c5c-3007-42ea-8088-7c5138ccb688	audio-1765133524892.webm	7911f2d9-b11b-4965-adc6-6dd58ae64cbc	2025-12-07 18:52:12.39	https://portfolioalex.com.br/boot-vendas/feda0153-b8a1-4e07-9299-ad9e099b1ec8-audio-1765133524892.webm	audio/webm	MODEL	sent	audio	\N	f	\N
3bb1bec3-190f-4b46-a7c2-4ab26439c958	audio-1765133577004.webm	7911f2d9-b11b-4965-adc6-6dd58ae64cbc	2025-12-07 18:53:06.906	https://portfolioalex.com.br/boot-vendas/68607740-e722-444b-825e-15325b0a96c6-audio-1765133577004.webm	audio/webm	MODEL	sent	audio	\N	f	\N
5b42b72e-0e00-4e33-8bd4-be6f0962aec9	audio-1765133742760.webm	772b5ae4-0de8-4dcb-8a75-0d6328bccb23	2025-12-07 18:56:02.815	https://portfolioalex.com.br/boot-vendas/cbc3d858-7fd8-4e3a-a9e3-fe791d6d4e54-audio-1765133742760.webm	audio/webm	MODEL	sent	audio	\N	f	\N
5b940170-42ab-43af-94d8-5ac354eceb30	audio-1765133840936.webm	48e82c4d-4616-4f3f-a858-42c02e993def	2025-12-07 18:57:44.406	https://portfolioalex.com.br/boot-vendas/d0bf427b-e673-430a-937e-a224de415cc3-audio-1765133840936.webm	audio/webm	MODEL	sent	audio	\N	f	\N
b752f1eb-fd0a-4ed5-963e-e5cd68902727	audio-1765133960979.webm	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 18:59:33.734	https://portfolioalex.com.br/boot-vendas/3b1cd9b9-3c7c-48d1-880a-268eb9e1eb9e-audio-1765133960979.webm	audio/webm	MODEL	sent	audio	\N	f	\N
fcbc41c1-d3bf-4de0-9ebb-48907acea6f2	Baita oferta não é ? Posso deixar seu kit separado aqui ? 	4ea18138-664b-4692-aad5-b1e98aa28081	2025-12-07 19:00:43.614	\N	\N	MODEL	sent	text	\N	f	\N
8e06ebda-6069-406c-8579-e8814d66c2b2	audio-1765134129026.webm	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-07 19:02:14.645	https://portfolioalex.com.br/boot-vendas/9a5e61d9-7d5c-4596-b364-48db03b784ae-audio-1765134129026.webm	audio/webm	MODEL	sent	audio	\N	f	\N
6b2ecbcb-aa53-4aa2-810e-79b039be547f	Bora recuperar essa potência ?	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-07 19:02:37.599	\N	\N	MODEL	sent	text	\N	f	\N
290c2a6c-0acd-4946-ae78-1777b9df7083	audio-1765134338844.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-07 19:05:44.29	https://portfolioalex.com.br/boot-vendas/33db47cc-010a-4f73-83be-a26a93e6a8fc-audio-1765134338844.webm	audio/webm	MODEL	sent	audio	\N	f	\N
ec74d807-145a-4258-a082-e119883edb92	audio-1765134371258.webm	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-07 19:06:19.217	https://portfolioalex.com.br/boot-vendas/a0b60b36-e3e8-4b9e-bc89-c14f4626562f-audio-1765134371258.webm	audio/webm	MODEL	sent	audio	\N	f	\N
a5ac17f2-608c-4a72-8140-5215eb244a14	Olia estes produto tei pir aí suplimento nada tei resultado	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-07 19:06:11.106	\N	\N	USER	read	text	wamid.HBgMNTU1NTkxMjQ1NjIyFQIAEhggQUM5NkU4NUM1MDdDQzdGQTc2RkNEQ0ZFNjBDQkU0RjQA	f	\N
0b2dabd3-d841-4a63-a9ed-d2fde657245b	audio-1765134532196.webm	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-07 19:09:05.606	https://portfolioalex.com.br/boot-vendas/06936808-177f-44b4-b03c-01608d14ea74-audio-1765134532196.webm	audio/webm	MODEL	sent	audio	\N	f	\N
2fae2370-38f5-4eb3-87df-56c6fa63ad7a	WhatsApp Video 2025-07-19 at 18.53.50.mp4	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-07 19:09:28.508	https://portfolioalex.com.br/boot-vendas/930a3c84-f64f-4080-b95d-9e317e4063e7-WhatsApp_Video_2025-07-19_at_18.53.50.mp4	video/mp4	MODEL	sent	video	\N	f	\N
6fddcef7-f2bf-4ef3-9038-642ba207d73e	WhatsApp Video 2025-07-19 at 14.31.49.mp4	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-07 19:09:41.737	https://portfolioalex.com.br/boot-vendas/c406c0d3-f640-4ed1-a506-b730bc592cfc-WhatsApp_Video_2025-07-19_at_14.31.49.mp4	video/mp4	MODEL	sent	video	\N	f	\N
ded0c827-6367-4c51-977d-4b0348f4d898	Isto todos mando	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-07 19:10:06.163	\N	\N	USER	read	text	wamid.HBgMNTU1NTkxMjQ1NjIyFQIAEhggQUM3MjlBRUMyMzNDRThDQUM4MUI5NUFGNEJDQ0NBNzUA	f	\N
af93ce23-69ee-4ee6-bf30-f913f4c09e7b	audio-1765134729054.webm	3d67f3c7-a9d3-4e08-80fc-df471fd1cb1c	2025-12-07 19:12:23.66	https://portfolioalex.com.br/boot-vendas/aa543143-f996-4bd4-bf79-457980e4216a-audio-1765134729054.webm	audio/webm	MODEL	sent	audio	\N	f	\N
7ccb2943-e0d4-45f7-b977-eabce560672d	audio-1765135192174.webm	cd902520-e181-474a-8668-42c4f417a021	2025-12-07 19:20:03.45	https://portfolioalex.com.br/boot-vendas/b096ed28-c16c-42ad-80e7-9a7aaeecfa44-audio-1765135192174.webm	audio/webm	MODEL	sent	audio	\N	f	\N
293a1dde-9366-481c-b418-12e5ca7f2297	Olá! Vi que você tem interesse em Martelo V8.	4e225d4c-0221-4a28-a461-8bcdaabad5e4	2025-12-08 01:56:03.765	\N	\N	MODEL	sent	text	\N	f	\N
ad8190e5-7542-4dcf-92d7-3ae138db7162	[Áudio]	4e225d4c-0221-4a28-a461-8bcdaabad5e4	2025-12-08 01:56:20.203	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
8eef971e-ce92-4d91-8ecf-3b042bbc333a	[Áudio]	4e225d4c-0221-4a28-a461-8bcdaabad5e4	2025-12-08 01:56:46.112	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
f2449d4e-29de-45f9-bb8d-f858e8df9ede	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	4e225d4c-0221-4a28-a461-8bcdaabad5e4	2025-12-08 01:56:57.907	\N	\N	MODEL	sent	text	\N	f	\N
abe1473d-15d9-4a9b-9ee0-0538099edfed	Olá! Vi que você tem interesse em Martelo V8.	892b4a3c-ddbe-4203-8fca-449d4d552983	2025-12-08 03:04:33.179	\N	\N	MODEL	sent	text	\N	f	\N
5c0879e3-01ca-4a74-90e9-cbedd17e675f	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	4e225d4c-0221-4a28-a461-8bcdaabad5e4	2025-12-08 01:55:52.177	\N	\N	USER	read	text	wamid.HBgNNTUxMTk2Njg1MDEzNBUCABIYIEFDMzk0NzU5RTZDRjc3NURDOUNBOTVBMzRFQkJERUI3AA==	f	\N
a4e6c716-514b-45b5-859b-dc30a1fa4942	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	892b4a3c-ddbe-4203-8fca-449d4d552983	2025-12-08 03:04:21.466	\N	\N	USER	read	text	wamid.HBgNNTUxMTkxNjc0NjU2NRUCABIYFDNBNkU1QjIzRTBFNTkxNDVEMjNDAA==	f	\N
8966581c-2916-44a7-9e10-289774109ecf	[Áudio]	892b4a3c-ddbe-4203-8fca-449d4d552983	2025-12-08 03:04:49.837	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
435728d4-8174-40a5-a5b6-a2d7fa03bd95	[Áudio]	892b4a3c-ddbe-4203-8fca-449d4d552983	2025-12-08 03:05:15.605	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
13e81cb3-f575-46eb-8c00-ad0e618f2f60	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	892b4a3c-ddbe-4203-8fca-449d4d552983	2025-12-08 03:05:27.71	\N	\N	MODEL	sent	text	\N	f	\N
08dfbfc0-83ee-453b-a936-d6ae32679021	[audio recebido]	4e225d4c-0221-4a28-a461-8bcdaabad5e4	2025-12-08 02:02:41.327	https://portfolioalex.com.br/boot-vendas/e694d478-a81d-4e9d-a510-f9935af14bb2-4e225d4c-0221-4a28-a461-8bcdaabad5e4-1765159360804-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUxMTk2Njg1MDEzNBUCABIYIEFDQTNCQkFGQTM0QTZDQkVDNkMxNjhBQTJFOTAxQUJEAA==	f	\N
24940132-c359-4f6f-9b11-c150317bee37	Oi bom dia, é o Alex novamente, ontem iniciamos nossa conversa muito tarde, vamos retomar agora ? 	892b4a3c-ddbe-4203-8fca-449d4d552983	2025-12-08 12:48:39.746	\N	\N	MODEL	sent	text	\N	f	\N
fb26e6ff-4777-4abb-b80d-8c871d4fc8b7	Me conta o que está acontecendo, como posso te ajudar ? 	892b4a3c-ddbe-4203-8fca-449d4d552983	2025-12-08 12:49:03.334	\N	\N	MODEL	sent	text	\N	f	\N
1d26f247-5b58-43aa-9152-2bf138d6f2fe	Sobre os áudio que mandei ontem ficou alguma dúvida?	892b4a3c-ddbe-4203-8fca-449d4d552983	2025-12-08 12:49:20.572	\N	\N	MODEL	sent	text	\N	f	\N
0e211a39-4155-41f8-bc64-7a7112d1707b	Vamos dar início ao seu tratamento e recuperar aquela potência que você tinha aos 18 anos ? 	892b4a3c-ddbe-4203-8fca-449d4d552983	2025-12-08 12:50:27.091	\N	\N	MODEL	sent	text	\N	f	\N
6ad2d779-a9eb-478e-93d5-7b84a19fae00	Não	892b4a3c-ddbe-4203-8fca-449d4d552983	2025-12-08 13:16:57.772	\N	\N	USER	read	text	wamid.HBgNNTUxMTkxNjc0NjU2NRUCABIYFDNBMzVCREJCRDkwMjBDRkVGMzE0AA==	f	\N
0f7a8f24-de06-4dd6-8067-6139363289f5	Olá! Vi que você tem interesse em Martelo V8.	238c83b4-1da0-4cc6-9584-e49cb44db7cd	2025-12-08 17:09:40.203	\N	\N	MODEL	sent	text	\N	f	\N
46b3eae1-bb1d-4440-a857-8051585c5b3e	[Áudio]	238c83b4-1da0-4cc6-9584-e49cb44db7cd	2025-12-08 17:09:57.71	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
b000ffea-e762-43fe-abdc-36c890c1e3fb	[Áudio]	238c83b4-1da0-4cc6-9584-e49cb44db7cd	2025-12-08 17:10:23.428	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
b8ba9d9e-faff-4a51-8879-27eb634a62aa	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	238c83b4-1da0-4cc6-9584-e49cb44db7cd	2025-12-08 17:10:35.311	\N	\N	MODEL	sent	text	\N	f	\N
7379dac8-d017-49a7-a1ba-c2077a4391b1	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	238c83b4-1da0-4cc6-9584-e49cb44db7cd	2025-12-08 17:09:28.647	\N	\N	USER	read	text	wamid.HBgMNTUzMTgzOTY1OTE4FQIAEhggQUM5NjkxMjZGM0JBREM2MjQ2QjdEQzBGRDk0RThERDEA	f	\N
3bdec841-71a9-4bab-8709-dabbd387afe3	[Áudio]	238c83b4-1da0-4cc6-9584-e49cb44db7cd	2025-12-08 18:22:13.871	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2007%20fluxo%20V8%20fechamento.opus?alt=media&token=dda1d767-9e8f-4d02-a253-f316123888fd	\N	MODEL	sent	audio	\N	f	\N
f775dc5d-fed3-4c5a-a8af-c0e78a8eaa10	[Imagem]	238c83b4-1da0-4cc6-9584-e49cb44db7cd	2025-12-08 18:22:31.882	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/Pre%C3%A7o%20com%20dois%20potes%20inicial.png?alt=media&token=1a5c86b4-8782-4057-890f-74eca39a7cc3	\N	MODEL	sent	image	\N	f	\N
e7cbad1a-4d01-47ee-ad11-637a9f4ec6d8	[Áudio]	238c83b4-1da0-4cc6-9584-e49cb44db7cd	2025-12-08 18:22:49.741	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2008%20fluxo%20V8.opus?alt=media&token=78dadf14-f8a0-4b1d-84ea-a451a5a8a515	\N	MODEL	sent	audio	\N	f	\N
8715d7c7-e9ed-4c77-83e4-51c822d91da5	Pode escolher um dos 2 kits acima. Qual você prefere para resolver seu problema de vez?	238c83b4-1da0-4cc6-9584-e49cb44db7cd	2025-12-08 18:22:55.601	\N	\N	MODEL	sent	text	\N	f	\N
13311926-82e3-4c5b-a19a-7485f37786f0	Olá! Vi que você tem interesse em Martelo V8.	00f430a6-e864-45cf-8b9f-474a6e7f41d0	2025-12-08 22:01:19.732	\N	\N	MODEL	sent	text	\N	f	\N
c5a07282-e241-4f49-be3b-e280a04bcd91	[Áudio]	00f430a6-e864-45cf-8b9f-474a6e7f41d0	2025-12-08 22:01:35.46	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
26077ada-5540-466f-ab51-1ed4f2321e96	[Áudio]	00f430a6-e864-45cf-8b9f-474a6e7f41d0	2025-12-08 22:02:00.658	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
c432ddcc-453e-4dcb-9453-7eb3e6b175b7	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	00f430a6-e864-45cf-8b9f-474a6e7f41d0	2025-12-08 22:02:12.312	\N	\N	MODEL	sent	text	\N	f	\N
56daf299-9c52-4263-a733-d6b5200b48d6	Quanto custa esse procedimento	238c83b4-1da0-4cc6-9584-e49cb44db7cd	2025-12-08 18:21:41.748	\N	\N	USER	read	text	wamid.HBgMNTUzMTgzOTY1OTE4FQIAEhggQUNDMDQ4MERDNUI2RDZFMDgxNEU5OEI0Q0E2Q0YzQTAA	f	\N
12a11e15-244c-445d-948a-b7d566295034	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	00f430a6-e864-45cf-8b9f-474a6e7f41d0	2025-12-08 22:01:08.522	\N	\N	USER	read	text	wamid.HBgMNTU2MjkyMzQ0NjQwFQIAEhggQUMyODFGMzg3RDU0OUVBMTM2MjMyREFEMkU5NDFDMjgA	f	\N
f01271c8-d68c-4a20-a397-617667f8b919	Olá! Vi que você tem interesse em Martelo V8.	20a75a6b-1dfb-4218-afee-80312bfd1307	2025-12-09 00:08:52.684	\N	\N	MODEL	sent	text	\N	f	\N
7a92b86c-a3f7-4dd1-a2da-6d98ff070d72	[Áudio]	20a75a6b-1dfb-4218-afee-80312bfd1307	2025-12-09 00:09:09.587	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
64f2ac1e-fe76-4bdd-b07b-6b7d875878cc	[Áudio]	20a75a6b-1dfb-4218-afee-80312bfd1307	2025-12-09 00:09:35.482	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
c5d243fe-334a-407e-8b5a-b1e58427801c	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	20a75a6b-1dfb-4218-afee-80312bfd1307	2025-12-09 00:09:47.471	\N	\N	MODEL	sent	text	\N	f	\N
529acf96-30f8-434a-930b-1c772c5c26dd	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	20a75a6b-1dfb-4218-afee-80312bfd1307	2025-12-09 00:08:41.208	\N	\N	USER	read	text	wamid.HBgMNTUzMTk4OTg0NTc5FQIAEhggQUNFQzVDRkUxMzUwM0FGRjRCMEVDNTBFRUZBMEYwNDUA	f	\N
c9138d68-bcb6-4991-a6ff-7d35973ee404	audio-1765281887919.webm	32207577-033e-42c8-aef5-1685384701c3	2025-12-09 12:04:57.405	https://portfolioalex.com.br/boot-vendas/4b27ab21-a489-4cc5-b1a9-a6bfde05ccc7-audio-1765281887919.webm	audio/webm	MODEL	sent	audio	\N	f	\N
627dd358-015b-42e0-b39b-776602020075	audio-1765281914342.webm	32207577-033e-42c8-aef5-1685384701c3	2025-12-09 12:05:20.004	https://portfolioalex.com.br/boot-vendas/b93bee7d-98dd-4e19-af78-ed188205c0d6-audio-1765281914342.webm	audio/webm	MODEL	sent	audio	\N	f	\N
6a9ffa0b-8a95-4b87-a06b-6d18ed3e63ce	audio-1765281941217.webm	32207577-033e-42c8-aef5-1685384701c3	2025-12-09 12:05:46.424	https://portfolioalex.com.br/boot-vendas/afc8dd6b-5ad5-4ae8-9f92-594bb4021321-audio-1765281941217.webm	audio/webm	MODEL	sent	audio	\N	f	\N
5f04ba09-e46e-42e2-acfe-fd0a6a17beab	audio-1765282054142.webm	20a75a6b-1dfb-4218-afee-80312bfd1307	2025-12-09 12:07:43.372	https://portfolioalex.com.br/boot-vendas/510b0c9b-5508-45c4-8cde-120dfd6e987d-audio-1765282054142.webm	audio/webm	MODEL	sent	audio	\N	f	\N
524a4720-313d-4919-8af7-56f2ff7d76c4	510b0c9b-5508-45c4-8cde-120dfd6e987d-audio-1765282054142.mp3	00f430a6-e864-45cf-8b9f-474a6e7f41d0	2025-12-09 12:18:39.422	https://portfolioalex.com.br/boot-vendas/bbcbcc9c-3888-4222-bd07-aa0cfc12b7f5-510b0c9b-5508-45c4-8cde-120dfd6e987d-audio-1765282054142.mp3	audio/mpeg	MODEL	sent	audio	\N	f	\N
6c795b8e-a687-4625-adcf-b33c8441dee4	audio-1765282830485.webm	238c83b4-1da0-4cc6-9584-e49cb44db7cd	2025-12-09 12:20:43.782	https://portfolioalex.com.br/boot-vendas/6831bc32-fadf-41a8-b9ce-bbc499b63666-audio-1765282830485.webm	audio/webm	MODEL	sent	audio	\N	f	\N
73b9dfb3-f182-472d-a4a2-2bcdb90a8b72	WhatsApp Video 2025-07-19 at 14.31.49.mp4	238c83b4-1da0-4cc6-9584-e49cb44db7cd	2025-12-09 12:21:21.986	https://portfolioalex.com.br/boot-vendas/07d9a322-27cd-46c7-a62f-74ee7cbe70ba-WhatsApp_Video_2025-07-19_at_14.31.49.mp4	video/mp4	MODEL	sent	video	\N	f	\N
21b47145-60c4-4196-8842-d85683927195	WhatsApp Video 2025-07-19 at 18.53.50.mp4	238c83b4-1da0-4cc6-9584-e49cb44db7cd	2025-12-09 12:21:39.354	https://portfolioalex.com.br/boot-vendas/d3f2b335-59a7-4e71-a95d-803e4b5562e1-WhatsApp_Video_2025-07-19_at_18.53.50.mp4	video/mp4	MODEL	sent	video	\N	f	\N
d50b3d3d-d6a1-4cb8-9d45-6457ef95040b	audio-1765282921601.webm	238c83b4-1da0-4cc6-9584-e49cb44db7cd	2025-12-09 12:22:08.611	https://portfolioalex.com.br/boot-vendas/b31e07ed-4d25-469d-9f76-aa2f148a1889-audio-1765282921601.webm	audio/webm	MODEL	sent	audio	\N	f	\N
ffa104cc-9404-4ce9-a0a4-a9fac8f3f227	510b0c9b-5508-45c4-8cde-120dfd6e987d-audio-1765282054142.mp3	cdac593d-013a-4ad0-85c0-cae0da5dcd45	2025-12-09 14:06:07.237	https://portfolioalex.com.br/boot-vendas/2a75f5a7-8657-4e1b-876a-30a2ed352314-510b0c9b-5508-45c4-8cde-120dfd6e987d-audio-1765282054142.mp3	audio/mpeg	MODEL	sent	audio	\N	f	\N
b7e2c7d2-52a4-49b4-a552-dfc1ae85a442	De 297 por 197 são *100* reais de desconto oque achou ?	5cc0348c-8e52-4824-b543-2188ec6ea35e	2025-12-09 14:10:09.169	\N	\N	MODEL	sent	text	\N	f	\N
f8032a70-0159-4845-b0ac-cf534db7672b	Bom dia dona Esmeralda, tudo bem ? 	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-09 14:13:57.358	\N	\N	MODEL	sent	text	\N	f	\N
2451e733-c32b-4328-a607-512202342835	Podemos marcar a entrega?	7c2ebf93-a501-446d-8d6b-dbd18d28b549	2025-12-09 14:14:33.222	\N	\N	MODEL	sent	text	\N	f	\N
d89199bb-d967-465a-ac98-b318aeb312fb	Olá! Vi que você tem interesse em Martelo V8.	b8aa80a3-ccf1-48f6-9ac5-2518a45d615d	2025-12-09 15:28:41.129	\N	\N	MODEL	sent	text	\N	f	\N
6e8261ee-0bce-4e1f-9bf3-9578df065914	[Áudio]	b8aa80a3-ccf1-48f6-9ac5-2518a45d615d	2025-12-09 15:28:58.484	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
fec70517-0d46-481e-bccc-8579f879f00f	[Áudio]	b8aa80a3-ccf1-48f6-9ac5-2518a45d615d	2025-12-09 15:29:24.664	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
5ac6d8f9-4a54-4820-a6f2-b7e22f0689ca	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	b8aa80a3-ccf1-48f6-9ac5-2518a45d615d	2025-12-09 15:29:36.574	\N	\N	MODEL	sent	text	\N	f	\N
34f00acd-b706-46a1-8d2c-30c1bf71a4a8	Olá! Vi que você tem interesse em Martelo V8.	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 15:53:56.151	\N	\N	MODEL	sent	text	\N	f	\N
cda0ea88-723a-455f-a419-f700c3b1e33e	[Áudio]	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 15:54:11.485	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
d7892d42-db5c-4043-a022-62150c642096	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	b8aa80a3-ccf1-48f6-9ac5-2518a45d615d	2025-12-09 15:28:29.652	\N	\N	USER	read	text	wamid.HBgMNTU4Mjg3ODMyNjQ5FQIAEhggQUNCNTRFMzU2MEYwODMzNTYxODk3M0FFNENCRDAzREYA	f	\N
3ed8e1d4-0d65-4808-b0af-690c5378893c	[Áudio]	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 15:54:36.938	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
9face6aa-d024-4c18-ac7b-c19bc2352c31	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 15:54:49.314	\N	\N	MODEL	sent	text	\N	f	\N
4ad051b8-a3ea-4b60-99d7-dd9739008b09	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 15:53:44.566	\N	\N	USER	read	text	wamid.HBgNNTUxOTk5NDk5MzE4MBUCABIYIEFDOThFNTgwODRCN0E2NTdDNEQ1NzE0ODdERDM0NDYyAA==	f	\N
ee493bb1-0be0-48fc-affc-e7aa650ad301	[audio recebido]	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 16:09:44.939	https://portfolioalex.com.br/boot-vendas/b96667a6-1ee7-433b-9e0c-d436c699e698-46b684ea-f736-45e0-8554-9ccb26ac6e05-1765296584390-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUxOTk5NDk5MzE4MBUCABIYIEFDRUJDMjYxQUFERjhBOUI2M0IxNUE1MUVBQTlDQkM2AA==	f	\N
aed10437-2eca-4e92-9434-8c9af0c4a950	audio-1765299964400.webm	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 17:06:19.834	https://portfolioalex.com.br/boot-vendas/aad77713-e051-4166-92bc-c0f1e8b5e200-audio-1765299964400.webm	audio/webm	MODEL	sent	audio	\N	f	\N
e741eba2-107c-4484-88b1-44211a25482a	audio-1765300044960.webm	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 17:07:40.865	https://portfolioalex.com.br/boot-vendas/59120e46-8946-41a4-a769-6efbed1042b4-audio-1765300044960.webm	audio/webm	MODEL	sent	audio	\N	f	\N
c2b677a2-8ddc-45dc-a213-9dd5cc7d5015	PreÃ§o com dois potes inicial.png	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 17:08:02.492	https://portfolioalex.com.br/boot-vendas/45edd336-b972-4ab6-8af2-36a4b1d36f21-PreÃ§o_com_dois_potes_inicial.png	image/png	MODEL	sent	image	\N	f	\N
19f08726-57ff-437e-9c5e-36fde6381d79	audio-1765300159024.webm	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 17:09:28.213	https://portfolioalex.com.br/boot-vendas/746f3f87-d95f-44f5-a6a7-646d973a9bcd-audio-1765300159024.webm	audio/webm	MODEL	sent	audio	\N	f	\N
ec8dba41-9ef3-40bf-8b93-008a1c0222d5	audio-1765300244437.webm	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 17:10:56.632	https://portfolioalex.com.br/boot-vendas/c34cd9dc-1d4a-4889-bdc6-447be2931c28-audio-1765300244437.webm	audio/webm	MODEL	sent	audio	\N	f	\N
3b16834f-913f-4f0b-afce-7be4c35b8db0	audio-1765300402288.webm	b8aa80a3-ccf1-48f6-9ac5-2518a45d615d	2025-12-09 17:13:35.49	https://portfolioalex.com.br/boot-vendas/803dec4b-edcb-4d05-9538-cf3df212c4b6-audio-1765300402288.webm	audio/webm	MODEL	sent	audio	\N	f	\N
75046632-54be-4bd4-b051-be94b028c569	audio-1765300502744.webm	b8aa80a3-ccf1-48f6-9ac5-2518a45d615d	2025-12-09 17:15:14.775	https://portfolioalex.com.br/boot-vendas/9874b084-566d-437f-8bdb-6ade36c6b038-audio-1765300502744.webm	audio/webm	MODEL	sent	audio	\N	f	\N
d3e2498e-ec24-4aed-ba61-cd2bda2d89a1	Vamos iniciar seu tratamento hoje ? 	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 17:17:15.024	\N	\N	MODEL	sent	text	\N	f	\N
33c5591f-78bc-46bf-a667-bf1b583595f2	[audio recebido]	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 17:19:14.109	https://portfolioalex.com.br/boot-vendas/efd27f96-bfb5-4e22-bda9-6d13ce6dada6-46b684ea-f736-45e0-8554-9ccb26ac6e05-1765300753559-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUxOTk5NDk5MzE4MBUCABIYIEFDQjk3MjJGNzM2NTM0RTNGMzgyOUIxMkExQTYzRThFAA==	f	\N
1d8d282b-9763-4f39-b7e1-58ced4da9071	audio-1765301392165.webm	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 17:30:07.353	https://portfolioalex.com.br/boot-vendas/73917bb8-bf0b-4430-8d8d-8510f0041dc7-audio-1765301392165.webm	audio/webm	MODEL	sent	audio	\N	f	\N
94770e79-c9b7-4638-831d-e9e70c5c53df	IMG-20251206-WA0000.jpg	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 17:33:38.118	https://portfolioalex.com.br/boot-vendas/0a7e3b68-da06-4458-b040-dccf64c304b1-IMG-20251206-WA0000.jpg	image/jpeg	MODEL	sent	image	\N	f	\N
6bbf202d-f951-488c-b96b-99d2fa1343e1	[audio recebido]	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 17:34:18.076	https://portfolioalex.com.br/boot-vendas/dc2a4c1b-e171-4cf7-b209-c862ea6b3b30-46b684ea-f736-45e0-8554-9ccb26ac6e05-1765301657618-received.ogg	audio/ogg	USER	read	audio	wamid.HBgNNTUxOTk5NDk5MzE4MBUCABIYIEFDNzhEMDhGNDI2RjU0OTQ1RjU1NDE2RkE5OTNBODg2AA==	f	\N
814d9cce-a60f-4260-a7a8-ae9cc381dd3d	audio-1765301767530.webm	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 17:36:26.322	https://portfolioalex.com.br/boot-vendas/adb2628d-b569-49c9-ba7f-4b3af547bb8c-audio-1765301767530.webm	audio/webm	MODEL	sent	audio	\N	f	\N
2eb5a622-8050-463d-ae24-7a844ff9ed03	Aí ficaria 197 dois potes 100 reais de desconto ficaria bom assim ? 	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 17:37:59.551	\N	\N	MODEL	sent	text	\N	f	\N
b41d5e5c-6368-446a-9881-b2dd86d4adca	audio-1765302566248.webm	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 17:49:33.953	https://portfolioalex.com.br/boot-vendas/b3174464-69d4-4819-8a85-d67fa83c8739-audio-1765302566248.webm	audio/webm	MODEL	sent	audio	\N	f	\N
12d166b8-61f6-4675-9ec7-95ba488df3ac	audio-1765302782470.webm	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-09 17:53:10.739	https://portfolioalex.com.br/boot-vendas/e54c1e68-895a-44c7-a702-2050e02509a6-audio-1765302782470.webm	audio/webm	MODEL	sent	audio	\N	f	\N
5770078e-648b-42ee-826d-f7bd06600277	audio-1765365835096.webm	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-10 11:24:00.858	https://portfolioalex.com.br/boot-vendas/75c355ee-ad5d-4e4e-9f95-e972b3333022-audio-1765365835096.webm	audio/webm	MODEL	sent	audio	\N	f	\N
2af2e74f-35e2-468e-b7f4-9bf76fd024dc	Bom dia Sr Luis, tudo bem ? 	32207577-033e-42c8-aef5-1685384701c3	2025-12-10 11:36:20.768	\N	\N	MODEL	sent	text	\N	f	\N
7c288b77-b6b4-4a5a-a4d8-1597b7414cb0	Estou enviando pro Sr a confirmação do agendamento da entrega do martelo V8 	32207577-033e-42c8-aef5-1685384701c3	2025-12-10 11:37:03.875	\N	\N	MODEL	sent	text	\N	f	\N
b54f675b-ec1c-44f0-9f0c-17d254bb62c1	agendamento luis 01.png	32207577-033e-42c8-aef5-1685384701c3	2025-12-10 11:38:37.67	https://portfolioalex.com.br/boot-vendas/da2bd9b5-238e-443a-93fd-b0bba57a590d-agendamento_luis_01.png	image/png	MODEL	sent	image	\N	f	\N
d605af6e-92d7-467d-b7e6-53ad7f70703d	agendamento luis 02.png	32207577-033e-42c8-aef5-1685384701c3	2025-12-10 11:38:45.639	https://portfolioalex.com.br/boot-vendas/472caab5-0715-4202-9518-3f30876c0108-agendamento_luis_02.png	image/png	MODEL	sent	image	\N	f	\N
de3c4237-4e20-45f2-a92d-2ef1c4667a62	Qualquer duvida o Sr pode me chamar aqui ou pode entrar em contato com o central de entrega na segunda imagem que mandei pro Sr 	32207577-033e-42c8-aef5-1685384701c3	2025-12-10 11:39:50.377	\N	\N	MODEL	sent	text	\N	f	\N
3409639e-c1cd-41ef-b6a3-96e28947d2cb	Olá! Vi que você tem interesse em Martelo V8.	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-10 20:33:34.94	\N	\N	MODEL	sent	text	\N	f	\N
99dd7060-3315-40b6-a924-75f63f16a4c3	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-10 20:33:23.493	\N	\N	USER	read	text	wamid.HBgMNTU1NDk5OTI1MTc5FQIAEhggQUNFRDA0NjZFQ0I5NjIzNjc5RUQ2MDZFOUVCRkVBMEYA	f	\N
bad62185-fa8a-4e85-bc07-3ef285aec6e3	[Áudio]	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-10 20:33:51.036	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
47d5836a-9931-4447-8891-3f4df159d5ff	[Áudio]	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-10 20:34:16.727	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
d9a64c81-c18b-4995-98c2-80f197180508	Sim	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-10 20:34:24.139	\N	\N	USER	read	text	wamid.HBgMNTU1NDk5OTI1MTc5FQIAEhggQUNFQUVCM0UwNTQ2NkNCRDZERTRENjY0QjlEM0REOUMA	f	\N
92652d14-2289-4a03-b5b5-99f4c41f140e	Oi	e783acd3-892b-4032-bafd-b0d0807ece93	2026-03-24 00:10:00.873	\N	\N	USER	read	text	wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTY4MENCOTQyNDYwREQ3OEQwMkREQjI2NjQ0MEUyAA==	f	\N
9185cce7-3be6-4adb-943c-cf65935a457e	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-10 20:34:28.525	\N	\N	MODEL	sent	text	\N	f	\N
955dde4c-4f58-41df-8cca-b86485f5517c	Olá! Vi que você tem interesse em Martelo V8.	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-10 20:34:35.062	\N	\N	MODEL	sent	text	\N	f	\N
a2989769-8828-4ad3-b53a-cf5d6268f1b1	[Áudio]	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-10 20:34:49.75	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2001%20Sauda%C3%A7ao%20V8.opus?alt=media&token=4d3e3958-b082-4c16-b38a-8cfd59d3335c	\N	MODEL	sent	audio	\N	f	\N
f5fcb98c-16b8-4074-b6a2-7d64d3fa02c2	[Áudio]	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-10 20:35:15.249	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2002%20fluxo%20V8.opus?alt=media&token=76063435-76ea-4a25-aa95-2e856466f637	\N	MODEL	sent	audio	\N	f	\N
660dec09-887e-4325-aa19-4d22bc234dc7	Me conta com sinceridade, tá? O que tá mais difícil pra você hoje?\n👉 *É a ejaculação precoce, quando você goza rápido demais?*\n👉 *Ou é a disfunção erétil, quando o “amigão” não levanta ou não mantém firmeza?*	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-10 20:35:27.044	\N	\N	MODEL	sent	text	\N	f	\N
1a05d506-30ad-439d-8fdf-5c6572239d3f	Me desculpa o sinal da internet oscilou aqui acabou enviando a mesma mensagem várias vezes 	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-10 20:36:04.987	\N	\N	MODEL	sent	text	\N	f	\N
6f74d9e8-ab67-4514-a01c-12fa35ec0b0c	audio-1765399058752.webm	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-10 20:37:52.431	https://portfolioalex.com.br/boot-vendas/667dfae9-052e-44b3-8962-c466070b4d9d-audio-1765399058752.webm	audio/webm	MODEL	sent	audio	\N	f	\N
c6f287b9-a6ae-4b42-b502-228d78bd0ec9	audio-1765399116290.webm	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-10 20:38:45.835	https://portfolioalex.com.br/boot-vendas/ee6e515f-ef84-4466-9077-e6205665796c-audio-1765399116290.webm	audio/webm	MODEL	sent	audio	\N	f	\N
f0671b0b-5fe2-481f-b7af-2e7fa0b75abd	audio-1765399264276.webm	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-10 20:41:15.01	https://portfolioalex.com.br/boot-vendas/e858f2fb-f8d8-4897-84ec-e52566235ba1-audio-1765399264276.webm	audio/webm	MODEL	sent	audio	\N	f	\N
88199ae2-9500-488b-b8e9-234a251c7896	Fala meu amigo, tudo bem por ai ? conseguiu ver as informações que te mandei a cima ? ficou alguma duvida ? se quiser posso te explicar como funciona o tratamento para cada caso aqui 	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-11 00:30:23.028	\N	\N	MODEL	sent	text	\N	f	\N
b5f4190c-920e-40e1-b7f4-65839d059d34	E me desculpe novamente a bagunça com as mensagens repetidas, tem hora que nosso sistema não ajuda muito 😥	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-11 00:32:56.755	\N	\N	MODEL	sent	text	\N	f	\N
d1648f46-cd45-48ca-90b5-5f634f3e3d46	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	f6b8ac95-1bdb-476d-ac67-eabdfbb3de6f	2025-12-11 01:37:11.22	\N	\N	USER	read	text	wamid.HBgMNTU4NDkxNjY1MDAzFQIAEhggQUNCQjk4RDEwNTFEMzBEMTlCNDBGQUQ1ODNFNkNFREUA	f	\N
62e89689-3603-4d5e-a3b7-1a9b021ee320	Olá! Que bom que você se interessou pelo Martelo V8. \nPode ficar tranquilo que nosso atendimento aqui é 100% humano e seguro.	f6b8ac95-1bdb-476d-ac67-eabdfbb3de6f	2025-12-11 01:37:22.193	\N	\N	MODEL	sent	text	\N	f	\N
e929aad3-c5d4-451d-9eba-ea5a62fbb111	[Áudio]	f6b8ac95-1bdb-476d-ac67-eabdfbb3de6f	2025-12-11 01:37:33.033	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-1-funil-inicial-.mp3?alt=media&token=6dd47048-b9f4-4316-b00c-34a4d98635c1	\N	MODEL	sent	audio	\N	f	\N
446083ee-bce6-4330-8176-23d4c8170018	🤝 Pode falar tranquilo, o sigilo aqui é total. E lembrando: Pagamento só na Entrega!	f6b8ac95-1bdb-476d-ac67-eabdfbb3de6f	2025-12-11 01:37:38.961	\N	\N	MODEL	sent	text	\N	f	\N
c853fbd7-6cf6-4214-a600-d2e23b50f40c	[Áudio]	f6b8ac95-1bdb-476d-ac67-eabdfbb3de6f	2025-12-11 01:37:51.918	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-2-funil-inicial-.mp3?alt=media&token=9d0384b5-3952-4f4c-bca6-889af7f810d6	\N	MODEL	sent	audio	\N	f	\N
b0123c53-9784-41d1-9cbb-4b0f4356c70b	[Áudio]	f6b8ac95-1bdb-476d-ac67-eabdfbb3de6f	2025-12-11 01:38:03.933	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-3-funil-inicial-.mp3?alt=media&token=b4dac5b0-3192-4654-a723-4e15c778d139	\N	MODEL	sent	audio	\N	f	\N
0a34587e-6a27-48e1-9bdb-0475b8d378a6	Pra eu te ajudar, me diz o que incomoda mais hoje:\n\n1️⃣ Firmeza (Não sobe ou fica mole no meio)\n\n2️⃣ Tempo (Acaba rápido demais / Precoce)\nDigita o número ou me conta aqui 👇\n	f6b8ac95-1bdb-476d-ac67-eabdfbb3de6f	2025-12-11 01:38:10.743	\N	\N	MODEL	sent	text	\N	f	\N
892d947b-002c-4abd-a609-5a891609659e	Está por ai ? como posso te ajudar ? \nEstou aqui pra te ajudar 	f6b8ac95-1bdb-476d-ac67-eabdfbb3de6f	2025-12-11 01:43:07.059	\N	\N	MODEL	sent	text	\N	f	\N
fa2313a1-c0eb-4401-9b5e-9d095286ec84	Olá! Que bom que você se interessou pelo Martelo V8. \nPode ficar tranquilo que nosso atendimento aqui é 100% humano e seguro.	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 05:14:13.279	\N	\N	MODEL	sent	text	\N	f	\N
372b046c-54e0-4eb4-855c-7c10fd8cbaff	[Áudio]	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 05:14:25.901	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-1-funil-inicial-.mp3?alt=media&token=6dd47048-b9f4-4316-b00c-34a4d98635c1	\N	MODEL	sent	audio	\N	f	\N
8b2394cc-e5ed-4d98-be74-4fd543b4ad4e	🤝 Pode falar tranquilo, o sigilo aqui é total. E lembrando: Pagamento só na Entrega!	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 05:14:31.66	\N	\N	MODEL	sent	text	\N	f	\N
fc531d60-27d2-4505-93ec-e4d654d08dbc	[Áudio]	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 05:14:45.348	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-2-funil-inicial-.mp3?alt=media&token=9d0384b5-3952-4f4c-bca6-889af7f810d6	\N	MODEL	sent	audio	\N	f	\N
810d478a-0409-448e-9d8f-c7202ebb18d9	[Áudio]	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 05:14:57.427	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-3-funil-inicial-.mp3?alt=media&token=b4dac5b0-3192-4654-a723-4e15c778d139	\N	MODEL	sent	audio	\N	f	\N
3e78f86e-43af-47ec-955a-c941de410198	Pra eu te ajudar, me diz o que incomoda mais hoje:\n\n1️⃣ Firmeza (Não sobe ou fica mole no meio)\n\n2️⃣ Tempo (Acaba rápido demais / Precoce)\nDigita o número ou me conta aqui 👇\n	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 05:15:04.351	\N	\N	MODEL	sent	text	\N	f	\N
22c042ae-5780-4016-9a6e-477b9ff343b6	Olá! Que bom que você se interessou pelo Martelo V8. \nPode ficar tranquilo que nosso atendimento aqui é 100% humano e seguro.	88a40228-434f-4027-94f0-c0f4328c4e43	2025-12-11 10:14:33.649	\N	\N	MODEL	sent	text	\N	f	\N
9a0e52eb-5e4c-478f-bd77-979082a3be98	[Áudio]	88a40228-434f-4027-94f0-c0f4328c4e43	2025-12-11 10:14:44.792	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-1-funil-inicial-.mp3?alt=media&token=6dd47048-b9f4-4316-b00c-34a4d98635c1	\N	MODEL	sent	audio	\N	f	\N
4c87b5ea-af57-4b56-baa6-4a68dd5edd9f	🤝 Pode falar tranquilo, o sigilo aqui é total. E lembrando: Pagamento só na Entrega!	88a40228-434f-4027-94f0-c0f4328c4e43	2025-12-11 10:14:50.634	\N	\N	MODEL	sent	text	\N	f	\N
d432e5e4-8684-4c18-bb95-7445c53ed1ed	[Áudio]	88a40228-434f-4027-94f0-c0f4328c4e43	2025-12-11 10:15:03.771	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-2-funil-inicial-.mp3?alt=media&token=9d0384b5-3952-4f4c-bca6-889af7f810d6	\N	MODEL	sent	audio	\N	f	\N
3a21076d-5ad2-44b2-8d74-a73aa2d54eb3	[Áudio]	88a40228-434f-4027-94f0-c0f4328c4e43	2025-12-11 10:15:15.84	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-3-funil-inicial-.mp3?alt=media&token=b4dac5b0-3192-4654-a723-4e15c778d139	\N	MODEL	sent	audio	\N	f	\N
201ce049-fec9-4f20-9911-e794b7299b76	Pra eu te ajudar, me diz o que incomoda mais hoje:\n\n1️⃣ Firmeza (Não sobe ou fica mole no meio)\n\n2️⃣ Tempo (Acaba rápido demais / Precoce)\nDigita o número ou me conta aqui 👇\n	88a40228-434f-4027-94f0-c0f4328c4e43	2025-12-11 10:15:22.636	\N	\N	MODEL	sent	text	\N	f	\N
9bfff39e-3eb8-43d9-a872-9ec691c9f8a1	Bom dia	627dd90b-7131-4094-b198-340d315b86e1	2025-12-11 08:54:01.605	\N	\N	USER	read	text	wamid.HBgNNTUxMjk4MTEyOTM3OBUCABIYIEFDQTQxQzZFMjIzM0M1RkNDODg1OEVBNTVBMTY0QTQ0AA==	f	\N
cd9109ac-faa1-46c3-9f57-3de2c2f2b820	audio-1-funil-inicial-.mp3	627dd90b-7131-4094-b198-340d315b86e1	2025-12-11 10:24:53.484	https://portfolioalex.com.br/boot-vendas/bfaf86fd-cd30-4c25-b220-5a09be1d9ac1-audio-1-funil-inicial-.mp3	audio/mpeg	MODEL	sent	audio	\N	f	\N
669197ad-8d5d-49f6-8297-bd2c8f67d606	🤝 Pode falar tranquilo, o sigilo aqui é total. E lembrando: Pagamento só na Entrega!\n	627dd90b-7131-4094-b198-340d315b86e1	2025-12-11 10:25:14.294	\N	\N	MODEL	sent	text	\N	f	\N
bea44de3-0402-4d80-9f25-eccf50dc02e6	audio-2-funil-inicial-.mp3	627dd90b-7131-4094-b198-340d315b86e1	2025-12-11 10:25:30.436	https://portfolioalex.com.br/boot-vendas/7622125d-7b42-49a5-945a-367f50d334f0-audio-2-funil-inicial-.mp3	audio/mpeg	MODEL	sent	audio	\N	f	\N
276b18d6-7d21-4089-bd32-57fb15103cc2	audio-3-funil-inicial-.mp3	627dd90b-7131-4094-b198-340d315b86e1	2025-12-11 10:25:47.844	https://portfolioalex.com.br/boot-vendas/c83f0f88-b4cc-44e0-96f7-2346dc85faa2-audio-3-funil-inicial-.mp3	audio/mpeg	MODEL	sent	audio	\N	f	\N
f70d0bba-e421-4c5f-bf4b-810bb1b9ee19	Pra eu te ajudar, me diz o que incomoda mais hoje:\n\n1️⃣ Firmeza (Não sobe ou fica mole no meio)\n\n2️⃣ Tempo (Acaba rápido demais / Precoce)\nDigita o número ou me conta aqui 👇	627dd90b-7131-4094-b198-340d315b86e1	2025-12-11 10:26:07.039	\N	\N	MODEL	sent	text	\N	f	\N
72077e6e-6be5-4ccb-9949-46c055e9fe83	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 05:14:01.482	\N	\N	USER	read	text	wamid.HBgMNTU4MTczMDY5NTE3FQIAEhggQTUwNUZCNDM5RUIzODMzMDc4MjhDNTU1RUIwRjYwMDYA	f	\N
3d4c61c8-208f-4603-82b1-c19bafd20053	1	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 05:15:48.439	\N	\N	USER	read	text	wamid.HBgMNTU4MTczMDY5NTE3FQIAEhggQTUxMDdGMkREMUU1QzBGRUYyMTZGODI2RTQ3OUE3NDYA	f	\N
879a2ede-febb-460c-b8df-700d4cdbfe8c	audio-1765450198992.webm	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 10:44:23.532	https://portfolioalex.com.br/boot-vendas/a7059284-87fd-4ed7-a40a-4bd4da7257c2-audio-1765450198992.webm	audio/webm	MODEL	sent	audio	\N	f	\N
52d86dba-d654-4c6c-b445-fc0084b844b2	audio-1765450390219.webm	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 10:47:37.279	https://portfolioalex.com.br/boot-vendas/2fc417ec-1740-451e-92d8-6657098554ce-audio-1765450390219.webm	audio/webm	MODEL	sent	audio	\N	f	\N
7c7c1481-a27a-4fe2-94d8-b73b389e0de9	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	88a40228-434f-4027-94f0-c0f4328c4e43	2025-12-11 10:14:22.14	\N	\N	USER	read	text	wamid.HBgMNTU5ODgyMjc0NDMyFQIAEhggQUNDMjgxQkU3RDJDRDNFRThFQzM4MTY2RUUzREU5NDUA	f	\N
27119e52-2d4a-4828-9838-ddf789879c6c	audio-1765450872498.webm	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 10:56:07.301	https://portfolioalex.com.br/boot-vendas/797253d6-8f5f-4c99-9767-da301c535250-audio-1765450872498.webm	audio/webm	MODEL	sent	audio	\N	f	\N
fad4bd76-54de-49f5-aa27-c703c476719d	video 2.mp4	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 10:56:49.738	https://portfolioalex.com.br/boot-vendas/a0fec263-5229-4926-bbc8-de4680e1b8b4-video_2.mp4	video/mp4	MODEL	sent	video	\N	f	\N
a327760b-7b07-432d-9c1f-900dc886e17d	Boa tarde meu amigo, é o Alex aqui de novo 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:28:49.14	\N	\N	MODEL	sent	text	\N	f	\N
01e99211-85f4-48b7-887e-66deb077abe9	Conseguiu ver as informações que te mandei ? Ficou alguma dúvida sobre o produto? 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:29:17.698	\N	\N	MODEL	sent	text	\N	f	\N
9a2bdff5-dfc5-4f19-96d1-9eee764e3428	Consigo entregar pro Sr em menos de 48 hrs com o pagamento somente na entrega 100% seguro 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:30:54.353	\N	\N	MODEL	sent	text	\N	f	\N
c2b9faf1-eda4-42be-8977-e57eedd05305	De 3 a 5 dias o Sr já começa a sentir o efeito do tratamento elevando o tempo de duração na cama e fazendo ter um ereção firme e duradoura e ainda com o uso diário o Sr vai ter o *aumento* no tamanho e *engrossar* o pênis isso é um baita bônus não é ?	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:34:11.456	\N	\N	MODEL	sent	text	\N	f	\N
6e751afd-b055-4465-a24d-2e19f92df3f3	Valor se couber no meu bolso compro	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:36:23.227	\N	\N	USER	read	text	wamid.HBgMNTU4MTczMDY5NTE3FQIAEhggQTVFMDExMjU0OTQyQTBCNzcyQUNFOUVDRTNGNzQxNzEA	f	\N
0f970db6-78fa-4c76-8da2-05724b1aba84	Só me diz aqui se o Sr quer  começar com um tratamento mais curto para sentir o motor voltar a funcionar ou se já quer um tratamento mais completo 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:36:53.765	\N	\N	MODEL	sent	text	\N	f	\N
4e625b75-3e2c-4e1f-90f1-06ff33ada130	Curto	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:37:32.099	\N	\N	USER	read	text	wamid.HBgMNTU4MTczMDY5NTE3FQIAEhggQTUyMkYyNjM3MzVGRDU2Qjc5NTQ4QjU5NjFGNkEzNkEA	f	\N
4dd63d98-fdac-4997-b7c9-b9af342719b3	Vou te enviar os valores, hoje estou com um oferta que tenho certeza que o Sr vai gostar muito para o tratamento inicial 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:38:08.829	\N	\N	MODEL	sent	text	\N	f	\N
8dfbde7f-41f2-4ec6-b530-b49af16d23e0	PreÃ§o com dois potes inicial.png	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:38:49.473	https://portfolioalex.com.br/boot-vendas/093c4c01-ce92-4e47-8a10-c5fca333b84e-PreÃ§o_com_dois_potes_inicial.png	image/png	MODEL	sent	image	\N	f	\N
93e98a3e-8579-45e7-a634-58920c448b5d	Tem como fazer um pote por 200	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:39:20.733	\N	\N	USER	read	text	wamid.HBgMNTU4MTczMDY5NTE3FQIAEhggQTVBMTBGMUUzRTkzNTdDQzQ5MEQxQzkzNzEzNzdCMDAA	f	\N
681eb092-6622-4b46-9b39-989d0d0f406e	O nosso tratamento inicial de dois meses sai por 297 vem dois potes 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:39:22.399	\N	\N	MODEL	sent	text	\N	f	\N
fb8e2191-a4e0-4ad8-9e15-1c87934e9395	Vou fazer melhor pro Sr 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:39:39.086	\N	\N	MODEL	sent	text	\N	f	\N
4e474074-67de-407c-bbdf-365b8c071e46	197 os dois potes 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:39:48.822	\N	\N	MODEL	sent	text	\N	f	\N
e88e7433-09d2-4568-8b41-2283525b021b	Fica bom assim ?	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:40:01.578	\N	\N	MODEL	sent	text	\N	f	\N
72622dc4-c3c8-4718-b49c-0ea7ade1498b	Paga na entrega	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:40:03.329	\N	\N	USER	read	text	wamid.HBgMNTU4MTczMDY5NTE3FQIAEhggQTU3MUIxOTlGQTI2QTAxQzY4QkE5NzQ2RDlBMTJGNkYA	f	\N
de1ea780-1de4-4e14-be4d-195af5bfd2c9	Sim, somente na entrega 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:40:17.16	\N	\N	MODEL	sent	text	\N	f	\N
43313ce0-020e-4f8f-b8f6-378bd7931d75	Pode ser no cartão em até 12x ou Pix, débito, ou até mesmo no dinheiro se o Sr preferir 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:40:46.369	\N	\N	MODEL	sent	text	\N	f	\N
f727736a-c48d-4475-afd4-32237453d8ae	E pode ficar tranquilo é 100% a entrega discreta ninguém fica sabendo o que é 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:41:41.48	\N	\N	MODEL	sent	text	\N	f	\N
da79f6d8-ad26-4c6d-9651-a767264b5edb	Me passa o CEP do senhor para eu consultar e já te falo se consigo entregar para Sr amanhã 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 18:43:02.902	\N	\N	MODEL	sent	text	\N	f	\N
6c25a98c-5256-49c8-8d7f-e1f345af30ac	Boa tarde meu amigo, aqui é o Alex novamente, tudo bem por aí ?	88a40228-434f-4027-94f0-c0f4328c4e43	2025-12-11 18:47:51.414	\N	\N	MODEL	sent	text	\N	f	\N
3d5c14d4-1616-4a19-8ebe-5c0cf92c457d	Conseguiu ver as informações que te mandei ? Ficou alguma dúvida sobre o produto? \n\n	88a40228-434f-4027-94f0-c0f4328c4e43	2025-12-11 18:48:00.828	\N	\N	MODEL	sent	text	\N	f	\N
12e9edb7-4551-4b6f-a0a3-53f3ebc3daba	Consigo entregar pro Sr em menos de 48 hrs com o pagamento somente na entrega 100% seguro 	88a40228-434f-4027-94f0-c0f4328c4e43	2025-12-11 18:48:30.479	\N	\N	MODEL	sent	text	\N	f	\N
ffd6e772-203d-4377-afa5-503ac80f18e3	De 3 a 5 dias o Sr já começa a sentir o efeito do tratamento elevando o tempo de duração na cama e fazendo ter um ereção firme e duradoura e ainda com o uso diário o Sr vai ter o *aumento* no tamanho e *engrossar* o pênis isso é um baita bônus não é ?	88a40228-434f-4027-94f0-c0f4328c4e43	2025-12-11 18:48:56.287	\N	\N	MODEL	sent	text	\N	f	\N
f09b866c-4b31-41b7-926a-dce6d954300a	Só me diz aqui se o Sr quer  começar com um tratamento mais curto para sentir o motor voltar a funcionar ou se já quer um tratamento mais completo 	88a40228-434f-4027-94f0-c0f4328c4e43	2025-12-11 18:49:31.235	\N	\N	MODEL	sent	text	\N	f	\N
058e76dd-ad7f-4cbb-bb6c-f8b518192102	Boa tarde meu amigo é o Alex de novo 	627dd90b-7131-4094-b198-340d315b86e1	2025-12-11 18:50:07.162	\N	\N	MODEL	sent	text	\N	f	\N
b12195b0-888f-4826-94c0-0de1f85cbb40	Conseguiu ver aí informações que te mandei sobre o produto? Ficou alguma dúvida? 	627dd90b-7131-4094-b198-340d315b86e1	2025-12-11 18:50:38.276	\N	\N	MODEL	sent	text	\N	f	\N
9acb56a7-aa3c-41c7-bdc6-079edbcc7dfd	Consigo entregar pro Sr em menos de 48 hrs com o pagamento somente na entrega 100% seguro 	627dd90b-7131-4094-b198-340d315b86e1	2025-12-11 18:51:06.349	\N	\N	MODEL	sent	text	\N	f	\N
e9b8dbbf-c4ac-4882-8698-9ecd6d050b42	De 3 a 5 dias o Sr já começa a sentir o efeito do tratamento elevando o tempo de duração na cama e fazendo ter um ereção firme e duradoura e ainda com o uso diário o Sr vai ter o *aumento* no tamanho e *engrossar* o pênis isso é um baita bônus não é ?	627dd90b-7131-4094-b198-340d315b86e1	2025-12-11 18:51:42.283	\N	\N	MODEL	sent	text	\N	f	\N
419457a0-5ee2-4c4d-b1ba-da979d52e5bd	Só me diz aqui se o Sr quer  começar com um tratamento mais curto para sentir o motor voltar a funcionar ou se já quer um tratamento mais completo 	627dd90b-7131-4094-b198-340d315b86e1	2025-12-11 18:52:16.226	\N	\N	MODEL	sent	text	\N	f	\N
17a49ccb-afde-4cbf-844b-c8fa59846542	De 3 a 5 dias o Sr já começa a sentir o efeito do tratamento elevando o tempo de duração na cama e fazendo ter um ereção firme e duradoura e ainda com o uso diário o Sr vai ter o *aumento* no tamanho e *engrossar* o pênis isso é um baita bônus não é ?	f6b8ac95-1bdb-476d-ac67-eabdfbb3de6f	2025-12-11 18:54:48.89	\N	\N	MODEL	sent	text	\N	f	\N
263510af-2fe1-494f-916e-7fb7a5c6e490	Só me diz aqui se o Sr quer  começar com um tratamento mais curto para sentir o motor voltar a funcionar ou se já quer um tratamento mais completo  ?	f6b8ac95-1bdb-476d-ac67-eabdfbb3de6f	2025-12-11 18:55:28.838	\N	\N	MODEL	sent	text	\N	f	\N
592c50d1-31a9-436d-b8f4-217a15edf7ad	Boa tarde meu amigo, é o Alex aqui novamente 	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-11 18:57:55.535	\N	\N	MODEL	sent	text	\N	f	\N
460e0c6d-5ea9-4175-ab5e-bfc776703b1f	O Sr conseguiu ver a oferta que fiz pro Sr dois potes de 297 por *197* ? Ficou bom assim pro Sr ? 	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-11 18:59:00.266	\N	\N	MODEL	sent	text	\N	f	\N
a489d3cc-73a4-4d75-9b85-49e016942fe3	Eu consigo entregar para o Sr em menos de 48hrs com pagamento somente na entrega 100% seguro e discreto 	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-11 19:00:28.84	\N	\N	MODEL	sent	text	\N	f	\N
fa9d1d69-e86b-440a-aa6d-d134bd185427	De 3 a 5 dias o Sr já começa a sentir o efeito do tratamento elevando o tempo de duração na cama e fazendo ter um ereção firme e duradoura e ainda com o uso diário o Sr vai ter o *aumento* no tamanho e *engrossar* o pênis isso é um baita bônus não é ?	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-11 19:00:50.203	\N	\N	MODEL	sent	text	\N	f	\N
50eafea3-91a4-4a75-8048-fcb87aeb7188	Me passa o CEP do senhor e já te falo se consigo entregar para Sr amanhã 	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-11 19:02:45.022	\N	\N	MODEL	sent	text	\N	f	\N
faea976a-6091-4d9c-851d-220d3f154b6b	Boa noite meu amigo 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 21:50:21.598	\N	\N	MODEL	sent	text	\N	f	\N
fe75ae21-1ea8-40c8-9bc8-2aef31cc9ff4	Vamos agendar sua entrega ? 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 21:50:41.087	\N	\N	MODEL	sent	text	\N	f	\N
307666c6-82ad-4be1-a68e-30ada28b153e	AInda da tempo para entregar amanhã dia 12 ou no Sábado dia 13 ou na Segunda-feira dia 15 qual data fica melhor pra você ? 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-11 21:57:44.405	\N	\N	MODEL	sent	text	\N	f	\N
65378263-ee99-4a95-be3d-a76f4963e2d5	Olá! Que bom que você se interessou pelo Martelo V8. \nPode ficar tranquilo que nosso atendimento aqui é 100% humano e seguro.	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 10:17:07.05	\N	\N	MODEL	sent	text	\N	f	\N
17f880ef-299f-45ef-9bcb-9740d24b4e71	[Áudio]	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 10:17:19.748	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-1-funil-inicial-.mp3?alt=media&token=6dd47048-b9f4-4316-b00c-34a4d98635c1	\N	MODEL	sent	audio	\N	f	\N
54e997ca-9fe4-430a-9494-d1a44fd8f528	🤝 Pode falar tranquilo, o sigilo aqui é total. E lembrando: Pagamento só na Entrega!	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 10:17:25.683	\N	\N	MODEL	sent	text	\N	f	\N
624441f0-6b2f-4be8-8d4d-d6778c93cc97	[Áudio]	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 10:17:40.015	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-2-funil-inicial-.mp3?alt=media&token=9d0384b5-3952-4f4c-bca6-889af7f810d6	\N	MODEL	sent	audio	\N	f	\N
ffff5903-1e73-481c-ab74-de7db5602ea4	[Áudio]	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 10:17:51.921	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-3-funil-inicial-.mp3?alt=media&token=b4dac5b0-3192-4654-a723-4e15c778d139	\N	MODEL	sent	audio	\N	f	\N
24f11bbc-7f9b-4526-ae82-1f9b5807c836	Pra eu te ajudar, me diz o que incomoda mais hoje:\n\n1️⃣ Firmeza (Não sobe ou fica mole no meio)\n\n2️⃣ Tempo (Acaba rápido demais / Precoce)\nDigita o número ou me conta aqui 👇\n	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 10:17:58.752	\N	\N	MODEL	sent	text	\N	f	\N
60546f73-25a1-474d-af15-9fb4205d88bd	Olá! Que bom que você se interessou pelo Martelo V8. \nPode ficar tranquilo que nosso atendimento aqui é 100% humano e seguro.	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:27:14.121	\N	\N	MODEL	sent	text	\N	f	\N
2b1ae2ef-b495-4c7b-b046-54a6b00b4c36	[Áudio]	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:27:25.46	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-1-funil-inicial-.mp3?alt=media&token=6dd47048-b9f4-4316-b00c-34a4d98635c1	\N	MODEL	sent	audio	\N	f	\N
a8a7e743-6743-4b30-8ea7-ef4942704501	🤝 Pode falar tranquilo, o sigilo aqui é total. E lembrando: Pagamento só na Entrega!	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:27:31.372	\N	\N	MODEL	sent	text	\N	f	\N
689b9fa4-5240-49bb-93d3-6db3796d5a87	[Áudio]	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:27:44.239	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-2-funil-inicial-.mp3?alt=media&token=9d0384b5-3952-4f4c-bca6-889af7f810d6	\N	MODEL	sent	audio	\N	f	\N
982e3450-d61c-4ccd-ba23-be6d343ef699	[Áudio]	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:27:55.722	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-3-funil-inicial-.mp3?alt=media&token=b4dac5b0-3192-4654-a723-4e15c778d139	\N	MODEL	sent	audio	\N	f	\N
ca9e3069-12de-4f5e-8cae-c56d1041bbeb	Pra eu te ajudar, me diz o que incomoda mais hoje:\n\n1️⃣ Firmeza (Não sobe ou fica mole no meio)\n\n2️⃣ Tempo (Acaba rápido demais / Precoce)\nDigita o número ou me conta aqui 👇\n	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:28:02.794	\N	\N	MODEL	sent	text	\N	f	\N
eccc0089-4d20-4381-910f-14515a192c5b	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 10:16:55.138	\N	\N	USER	read	text	wamid.HBgMNTU5MzkxMTE3NjQ2FQIAEhggQUMyNEQ0MzFEOUUwNEUwRjQyNEU3RTEyRkRENDJGRDcA	f	\N
0929fae6-96ca-45c0-92c0-4594bbc634b5	2	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 10:19:39.7	\N	\N	USER	read	text	wamid.HBgMNTU5MzkxMTE3NjQ2FQIAEhggQUMyQzY0RDY5OUYxODgwMTRCRjU5NEMwRjMzQjVFRUYA	f	\N
c12a8073-ab79-4346-8a82-cb13698eb17f	Olá! Que bom que você se interessou pelo Martelo V8. \nPode ficar tranquilo que nosso atendimento aqui é 100% humano e seguro.	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:28:10.596	\N	\N	MODEL	sent	text	\N	f	\N
3c0d8cf5-3d58-4037-870f-1a0fac59d387	[Áudio]	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:28:21.072	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-1-funil-inicial-.mp3?alt=media&token=6dd47048-b9f4-4316-b00c-34a4d98635c1	\N	MODEL	sent	audio	\N	f	\N
eb0158dc-1ac8-491c-bdef-6031c28c26ce	🤝 Pode falar tranquilo, o sigilo aqui é total. E lembrando: Pagamento só na Entrega!	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:28:27.072	\N	\N	MODEL	sent	text	\N	f	\N
7f6f85f7-cdbc-4fa6-9a23-b90c774d9883	Oi! 👋 Gostaria de saber mais sobre o Martelo V8	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:27:02.276	\N	\N	USER	read	text	wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUNEQUYzNTlBMUNFMUQ5QUU2MjFGMTQzMzQ1M0MwMTQA	f	\N
9a56e200-5c6a-428a-b996-8079c63ad28a	Ok	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:27:59.541	\N	\N	USER	read	text	wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUM1NDc3MEE4Qjk2MkNDRTUyMkRFOEQyNTMxMjc4QzQA	f	\N
aa2f4ced-b425-4e9e-9863-111e58e91d26	[Áudio]	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:28:40.544	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-2-funil-inicial-.mp3?alt=media&token=9d0384b5-3952-4f4c-bca6-889af7f810d6	\N	MODEL	sent	audio	\N	f	\N
6dfda41c-773d-424a-ac8c-f0de650dc19c	Ok	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:28:50.217	\N	\N	USER	read	text	wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUMyN0RBRkQyOUM1Q0Q0NERBN0QyRTM3MDBGOTA4MjgA	f	\N
014b5360-4ae3-40f3-a1d8-10874468b642	[Áudio]	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:28:52.279	https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-3-funil-inicial-.mp3?alt=media&token=b4dac5b0-3192-4654-a723-4e15c778d139	\N	MODEL	sent	audio	\N	f	\N
459312be-a681-4e87-ad8a-9b357351d13c	Pra eu te ajudar, me diz o que incomoda mais hoje:\n\n1️⃣ Firmeza (Não sobe ou fica mole no meio)\n\n2️⃣ Tempo (Acaba rápido demais / Precoce)\nDigita o número ou me conta aqui 👇\n	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:28:59.204	\N	\N	MODEL	sent	text	\N	f	\N
54c173f3-a3ac-4bfb-a273-5cd99ae9d493	2 tempo	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 10:40:07.233	\N	\N	USER	read	text	wamid.HBgMNTU5MzkxMTE3NjQ2FQIAEhggQUM4NTdBMUU3NDFFQTA0ODQzOEQwMUUzQjhGMEVBRkQA	f	\N
a62eed60-f65e-4bad-980f-9ad07a36e116	audio-1765539499773.webm	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 11:38:30.289	https://portfolioalex.com.br/boot-vendas/6058ee73-ac35-458d-a1b1-8fb4d57ab634-audio-1765539499773.webm	audio/webm	MODEL	sent	audio	\N	f	\N
531a53e1-fb36-45df-897b-f7896b0d4587	audio-1765539634273.webm	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 11:40:45.292	https://portfolioalex.com.br/boot-vendas/daa43344-42f9-450c-a572-4ae880cbd1ba-audio-1765539634273.webm	audio/webm	MODEL	sent	audio	\N	f	\N
c7473bb7-96e0-47c4-ab51-3e983baeb586	audio-1765539705088.webm	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 11:41:56.732	https://portfolioalex.com.br/boot-vendas/6311d76f-38c7-40da-8aa1-258492de5894-audio-1765539705088.webm	audio/webm	MODEL	sent	audio	\N	f	\N
cc248643-8d49-47e6-bf70-37a32d5e1eb7	De 3 a 5 dias o Sr já começa a sentir o efeito do tratamento elevando o tempo de duração na cama e fazendo ter um ereção firme e duradoura e ainda com o uso diário o Sr vai ter o *aumento* no tamanho e *engrossar* o pênis isso é um baita bônus não é ?	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 11:43:47.093	\N	\N	MODEL	sent	text	\N	f	\N
bcff3d3c-2885-41e3-9215-c0fbab01cfd2	Só me diz aqui se o Sr quer  começar com um tratamento mais curto para sentir o motor voltar a funcionar ou se já quer um tratamento mais completo \n	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 11:44:10.072	\N	\N	MODEL	sent	text	\N	f	\N
03e8e3ec-80c7-4f91-b8a4-b3ffc602d6b2	1 e 2	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:29:17.314	\N	\N	USER	read	text	wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUM5QzkzNkZBMUI1MTU3OEFCNEIyMzBDMDM5RTc3OTUA	f	\N
59b0d2e5-15a7-45b0-808e-96c395ce9ded	audio-1765539931592.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:45:42.615	https://portfolioalex.com.br/boot-vendas/38f5ba09-ec44-40ea-8517-cd79d46cf68d-audio-1765539931592.webm	audio/webm	MODEL	sent	audio	\N	f	\N
23cd088e-b5b2-469e-a45c-a155f9da4714	audio-1765540024007.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:47:21.066	https://portfolioalex.com.br/boot-vendas/d9cfbc7e-5701-4e17-ac93-b71128c730bc-audio-1765540024007.webm	audio/webm	MODEL	sent	audio	\N	f	\N
3c827e2b-e14f-41d1-8de9-aeb1fd7afe41	Isso tá bom	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 11:47:45.519	\N	\N	USER	read	text	wamid.HBgMNTU5MzkxMTE3NjQ2FQIAEhggQUMyRjJBNUVFMDczNzhEMjM3MThDMDAxRkZEQjE1NTkA	f	\N
e8f951fc-65fa-4ae9-867a-9ed881814200	audio-1765540144284.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:49:13.572	https://portfolioalex.com.br/boot-vendas/07272d0c-65f7-43b6-a65a-495493b46767-audio-1765540144284.webm	audio/webm	MODEL	sent	audio	\N	f	\N
f9d79053-ab6a-438e-ae77-2785f9a81f54	De 3 a 5 dias o Sr já começa a sentir o efeito do tratamento elevando o tempo de duração na cama e fazendo ter um ereção firme e duradoura e ainda com o uso diário o Sr vai ter o *aumento* no tamanho e *engrossar* o pênis isso é um baita bônus não é ?	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:50:29.075	\N	\N	MODEL	sent	text	\N	f	\N
4dfb8951-9536-485d-bedd-52081e1a3ee3	Só me diz aqui se o Sr quer  começar com um tratamento mais curto para sentir o motor voltar a funcionar ou se já quer um tratamento mais completo 	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:50:52.075	\N	\N	MODEL	sent	text	\N	f	\N
aa1f94d6-faf3-4077-82a5-7c5e2e9693d2	E lembrando que o pagamento é somente na entrega 100% seguro, consigo entregar pro Sr em menos de 48hrs talvez até hoje dependendo da sua região 	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:51:59.621	\N	\N	MODEL	sent	text	\N	f	\N
367e83a5-7c51-4366-954f-d09022e5ebef	E lembrando que o pagamento é somente na entrega 100% seguro, consigo entregar pro Sr em menos de 48hrs talvez até hoje dependendo da sua região	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 11:52:37.863	\N	\N	MODEL	sent	text	\N	f	\N
91e481e0-45a3-4626-831d-b0c6405dbd38	Santarém no Pará	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 11:55:09.25	\N	\N	USER	read	text	wamid.HBgMNTU5MzkxMTE3NjQ2FQIAEhggQUM1MkYxQTg5NTlERTBGM0ZBRUY5QkRFNDFCNThFNkIA	f	\N
0c3c91c9-3000-421a-b6cb-6f2cc63f85c1	audio-1765540500539.webm	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 11:55:20.213	https://portfolioalex.com.br/boot-vendas/cca15eea-a1d4-4c9f-940b-eff26cef2e38-audio-1765540500539.webm	audio/webm	MODEL	sent	audio	\N	f	\N
a4f2967d-7d6c-4728-bb6f-4def675b0649	IMG-20251130-WA0005.jpg	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 11:56:07.048	https://portfolioalex.com.br/boot-vendas/583564ed-30ad-4a76-ab91-f961bb4cdb5d-IMG-20251130-WA0005.jpg	image/jpeg	MODEL	sent	image	\N	f	\N
8ba2bb3a-0048-4e71-ae7a-b47ded548a51	Tratamento completo	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 11:56:34.025	\N	\N	USER	read	text	wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUM3QzZFQTAzRTk1NzIyQ0JFQTM2QTIyMjcxQzI1MkIA	f	\N
d07ebbb7-38e8-4d63-a6dd-37822fd00ac3	audio-1765540617843.webm	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 11:57:07.858	https://portfolioalex.com.br/boot-vendas/66945df0-f144-4f9a-b580-af9ec43970db-audio-1765540617843.webm	audio/webm	MODEL	sent	audio	\N	f	\N
78472cd1-c4e4-4cc1-8682-20001980d908	É comprimidos é	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 11:57:29.912	\N	\N	USER	read	text	wamid.HBgMNTU5MzkxMTE3NjQ2FQIAEhggQUM4MTU1QTI0NTU1OUI0QzMyN0M3OUE3NTdDMTVFMTIA	f	\N
3a2065ba-d21d-416f-a058-72b26f81a7d7	audio-1765540701210.webm	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 11:58:28.487	https://portfolioalex.com.br/boot-vendas/e2e8a0b4-b95b-43a6-a6a8-065eb4af1cc0-audio-1765540701210.webm	audio/webm	MODEL	sent	audio	\N	f	\N
439f8c50-dfc1-4f3f-9f48-e57b02dd2681	audio-1765540799932.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:00:17.631	https://portfolioalex.com.br/boot-vendas/e8eca870-32ea-47de-aee8-a68ff25ad4ad-audio-1765540799932.webm	audio/webm	MODEL	sent	audio	\N	f	\N
5afcc3f3-9a62-419c-93cf-9558002dace8	PreÃ§o com dois potes inicial.png	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:00:47.298	https://portfolioalex.com.br/boot-vendas/c62d186e-d9d6-495d-b9b2-b78482edcce7-PreÃ§o_com_dois_potes_inicial.png	image/png	MODEL	sent	image	\N	f	\N
a0e7fea3-b27b-47be-a933-51014f03a4fe	audio-1765540909258.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:02:01.058	https://portfolioalex.com.br/boot-vendas/07da05ca-c69f-459f-bcda-5dbacf9131cf-audio-1765540909258.webm	audio/webm	MODEL	sent	audio	\N	f	\N
1dd803a4-9840-41e2-86ff-74878b2572c1	audio-1765540942317.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:02:28.654	https://portfolioalex.com.br/boot-vendas/1df7174f-6d96-4ad5-b699-304e5369e6a3-audio-1765540942317.webm	audio/webm	MODEL	sent	audio	\N	f	\N
5b289c98-56ff-46f1-939e-57ea35fa40e8	Por mais que seja comprimido pode ficar tranquilo tá, ele não tem contra indicação, por ser 100% natural e de fácil ingestão 	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 12:06:25.418	\N	\N	MODEL	sent	text	\N	f	\N
46cb1797-50dd-4d40-b533-ff88e4f84dac	Me manda o CEP da residência do Sr pra eu consultar a disponibilidade de entrega pro Sr 	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 12:07:06.695	\N	\N	MODEL	sent	text	\N	f	\N
732fc080-4a1e-4b15-a30c-2661650f2f3c	Hoje o kit de 6 meses está saindo de 477 por *397*  12x de 42,37 quase 100 reais de desconto é um baita desconto né? 	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:10:53.406	\N	\N	MODEL	sent	text	\N	f	\N
4112fe77-8345-4f81-8e57-acb5a8fb1149	Como  vou saber q não é golpe	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:11:51.843	\N	\N	USER	read	text	wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUM5MkVCMzk1NTA4MjVFREM5QjZCQjU1RTQ4MDIzOTAA	f	\N
f8bb13b1-02a3-429e-831a-a2b7ac4725ee	audio-1765541690222.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:15:03.449	https://portfolioalex.com.br/boot-vendas/4025e830-581b-4539-a046-c79290010e01-audio-1765541690222.webm	audio/webm	MODEL	sent	audio	\N	f	\N
a702b38b-7712-4664-81a1-8d2e5191700c	audio-1765541786747.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:16:44.29	https://portfolioalex.com.br/boot-vendas/883bc5dd-0011-41b2-8fef-2608fba362ca-audio-1765541786747.webm	audio/webm	MODEL	sent	audio	\N	f	\N
868bb03e-90d1-409a-beca-9228682d8ea7	video 01.mp4	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:18:14.016	https://portfolioalex.com.br/boot-vendas/ded0d1b5-50b3-4b3c-b389-1a1ea9ba5caf-video_01.mp4	video/mp4	MODEL	sent	video	\N	f	\N
3630fb96-38f2-4e1b-bbb2-070e9902dbec	WhatsApp Video 2025-07-19 at 14.31.49.mp4	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:22:00.746	https://portfolioalex.com.br/boot-vendas/d3745ecc-d7c2-458f-a226-7343aec9d561-WhatsApp_Video_2025-07-19_at_14.31.49.mp4	video/mp4	MODEL	sent	video	\N	f	\N
d4d38a26-9658-434c-88e2-329091d0bf4d	Dá uma olhadinha nos depoimentos de alguns clientes nosso a entrega é garantida e o resultado também 	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:23:01.847	\N	\N	MODEL	sent	text	\N	f	\N
14fe91ce-e9e7-4816-9295-fe7037091efb	Qual kit o Sr quer iniciar seu tratamento ? 	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:23:46.347	\N	\N	MODEL	sent	text	\N	f	\N
b286d457-5d77-4a6b-aefa-994467ae4895	video 2.mp4	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:25:29.381	https://portfolioalex.com.br/boot-vendas/e34bb1b8-3ec2-46c1-8e83-90f1ab879f31-video_2.mp4	video/mp4	MODEL	sent	video	\N	f	\N
c7325f2c-ce6c-40d1-bd3e-e2dc092c70f6	Vamos iniciar seu tratamento hoje ? 	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 12:26:08.521	\N	\N	MODEL	sent	text	\N	f	\N
e6f58167-317d-4e09-b805-5392bec9f467	O Sr conseguiu ver as informações que mandei a cima ? Ficou mais alguma dúvida? 	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:54:57.629	\N	\N	MODEL	sent	text	\N	f	\N
c83226e4-a3e2-4d50-a64d-b6ccea67fdcd	O que está faltando para fechamos hoje seu tratamento? 	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:55:55.896	\N	\N	MODEL	sent	text	\N	f	\N
2822a140-4423-41f4-956a-ec11fdafd78e	As festas de final de ano estão chegando, quanto mais cedo o Sr iniciar o tratamento melhor vai chegar para esses eventos e o melhor não vai estourar o champanhe antes da hora, nem deixar de proporcionar uma noite épica para a sua parceira 	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:57:37.934	\N	\N	MODEL	sent	text	\N	f	\N
d17f2a44-cbb4-462d-8e1a-dd1601619e81	Quanto mais cedo iniciar melhor vai chegar lá, me diz qual kit o Sr quer iniciar com o pagamento 100% seguro somente na entrega quando o Sr estiver com o produto em mãos ?\n	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 12:59:59.911	\N	\N	MODEL	sent	text	\N	f	\N
73647d89-d99a-4b9f-b79a-b9ab9c889a9b	O Sr conseguiu ver as informações que mandei a cima ? Ficou mais alguma dúvida? 	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 13:01:43.586	\N	\N	MODEL	sent	text	\N	f	\N
dbb87847-ed8e-45b5-a133-6093e3138790	12 potes	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:02:05.561	\N	\N	USER	read	text	wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUM3MjIwODlFMkUyNzREQTFFODdCODY1RUYxQUE0NkQA	f	\N
3ba02382-92cf-4942-87b5-7cd2c82dd40d	Show, me fala o CEP da residência do Sr que já te falo as datas que tenho disponibilidade pra entregar pro Sr 	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:03:06.599	\N	\N	MODEL	sent	text	\N	f	\N
2e518b39-05c9-414a-86c5-1381beab71b7	As festas de final de ano estão chegando, quanto mais cedo o Sr iniciar o tratamento melhor vai chegar para esses eventos e o melhor não vai estourar o champanhe antes da hora, nem deixar de proporcionar uma noite épica para a sua parceira 	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 13:04:03.356	\N	\N	MODEL	sent	text	\N	f	\N
3d3bc7a5-ff76-4b98-bf02-d5d4914e2b03	Quanto mais cedo iniciar melhor vai chegar lá, me diz qual kit o Sr quer iniciar com o pagamento 100% seguro somente na entrega quando o Sr estiver com o produto em mãos ?	5b17e0a4-c250-4f7e-be6b-f5f7fd61fcaa	2025-12-12 13:04:38.627	\N	\N	MODEL	sent	text	\N	f	\N
4dd60ad7-5cf8-46a5-92bf-6b9d3cf55158	Bom dia meu amigo tudo bem ? 	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-12 13:06:10.574	\N	\N	MODEL	sent	text	\N	f	\N
f43d4a93-917f-4542-976f-fa2d00bd7c00	O Sr conseguiu ver as informações que mandei a cima ? Ficou mais alguma dúvida? 	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-12 13:06:53.933	\N	\N	MODEL	sent	text	\N	f	\N
02cc0e05-528c-4d22-aa59-c7517cf3ffd3	O que está faltando para fechamos hoje seu tratamento? É valores, forma de pagamento, ou pagamento na entrega? Me manda aqui pra eu ajudar 	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-12 13:07:52.371	\N	\N	MODEL	sent	text	\N	f	\N
c6a2e13a-b634-4e6f-9a31-c385c5cc181d	As festas de final de ano estão chegando, quanto mais cedo o Sr iniciar o tratamento melhor vai chegar para esses eventos e o melhor não vai estourar o champanhe antes da hora, nem deixar de proporcionar uma noite épica para a sua parceira.	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-12 13:08:38.035	\N	\N	MODEL	sent	text	\N	f	\N
ef3d49c0-3601-46ae-9700-e9d91af5d569	Quanto mais cedo iniciar melhor vai chegar lá, me diz qual kit o Sr quer iniciar com o pagamento 100% seguro somente na entrega quando o Sr estiver com o produto em mãos ?	c7f66ef7-661c-485b-9a3d-84cbb369dab3	2025-12-12 13:08:45.268	\N	\N	MODEL	sent	text	\N	f	\N
b06253ff-5d46-4989-b91b-50f33edd3cc0	Bom dia meu amigo, tudo bem por aí ? 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-12 13:09:28.904	\N	\N	MODEL	sent	text	\N	f	\N
a53eca0a-4b21-47a7-8446-b9b5ac617c14	Queria ver com o Sr o que está faltando para iniciarmos o seu tratamento ainda hoje ? É o valor,  segurança, forma de pagamento ou dúvida sobre o pagamento somente na entrega? 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-12 13:11:02.609	\N	\N	MODEL	sent	text	\N	f	\N
00be1e44-398f-4a7a-ba87-5d1ee2829ea5	Me manda aqui pra eu te ajudar 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-12 13:11:18.428	\N	\N	MODEL	sent	text	\N	f	\N
3fa6bcd5-873c-48fe-8759-11746405ac6f	As festas de final de ano estão chegando, quanto mais cedo o Sr iniciar o tratamento melhor vai chegar para esses eventos e o melhor não vai estourar o champanhe antes da hora, nem deixar de proporcionar uma noite épica para a sua parceira. 	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-12 13:12:33.24	\N	\N	MODEL	sent	text	\N	f	\N
003081fd-fc3e-4454-b8b3-8792dfa2c559	Quanto mais cedo iniciar melhor vai chegar lá, me diz qual kit o Sr quer iniciar com o pagamento 100% seguro somente na entrega quando o Sr estiver com o produto em mãos ?	8df41abe-89ee-4619-92a4-e7315a3a9ba0	2025-12-12 13:12:46.105	\N	\N	MODEL	sent	text	\N	f	\N
15351ab5-3b39-4080-9cca-3e0567fcfda3	audio-1765545332880.webm	88a40228-434f-4027-94f0-c0f4328c4e43	2025-12-12 13:15:40.716	https://portfolioalex.com.br/boot-vendas/9fec58f3-a6f1-45cd-b4f4-8a7766893dd5-audio-1765545332880.webm	audio/webm	MODEL	sent	audio	\N	f	\N
157b5c70-18b4-4864-9427-012f8cf0afa0	As festas de final de ano estão chegando, quanto mais cedo o Sr iniciar o tratamento melhor vai chegar para esses eventos e o melhor não vai estourar o champanhe antes da hora, nem deixar de proporcionar uma noite épica para a sua parceira 	88a40228-434f-4027-94f0-c0f4328c4e43	2025-12-12 13:16:41.881	\N	\N	MODEL	sent	text	\N	f	\N
8b00482d-16ad-452a-9fac-6f950f970eab	\nQuanto mais cedo iniciar melhor vai chegar lá, me diz qual kit o Sr quer iniciar com o pagamento 100% seguro somente na entrega quando o Sr estiver com o produto em mãos ?	88a40228-434f-4027-94f0-c0f4328c4e43	2025-12-12 13:16:51.288	\N	\N	MODEL	sent	text	\N	f	\N
fd857f25-bde1-46c9-a7db-91d4ba7721f4	audio-1765545481701.webm	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-12 13:18:10.458	https://portfolioalex.com.br/boot-vendas/ef91d713-f3dd-4d0f-b9f4-4e73facae827-audio-1765545481701.webm	audio/webm	MODEL	sent	audio	\N	f	\N
bedf858b-ccd4-465d-8999-73282dcb1fcc	Queria ver com o Sr o que está faltando para iniciarmos o seu tratamento ainda hoje ? É o valor,  segurança, forma de pagamento ou dúvida sobre o pagamento somente na entrega? 	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-12 13:19:27.654	\N	\N	MODEL	sent	text	\N	f	\N
036c6cb5-c841-48c1-ba3b-d2b61d4db034	Me manda aqui pra eu te ajudar 	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-12 13:19:52.951	\N	\N	MODEL	sent	text	\N	f	\N
2cd1b5ab-aef8-45c2-b2ae-5848c0d88f50	As festas de final de ano estão chegando, quanto mais cedo o Sr iniciar o tratamento melhor vai chegar para esses eventos e o melhor não vai estourar o champanhe antes da hora, nem deixar de proporcionar uma noite épica para a sua parceira. 	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-12 13:20:16.386	\N	\N	MODEL	sent	text	\N	f	\N
5a2028da-0307-4d33-b754-f372b2138e8c	Quanto mais cedo iniciar melhor vai chegar lá, me diz qual kit o Sr quer iniciar com o pagamento 100% seguro somente na entrega quando o Sr estiver com o produto em mãos ?	46b684ea-f736-45e0-8554-9ccb26ac6e05	2025-12-12 13:20:27.615	\N	\N	MODEL	sent	text	\N	f	\N
97f1c0c9-8129-4fc6-9516-00c228bef830	36830-000	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:20:14.318	\N	\N	USER	read	text	wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUM0QTM1N0VENkZFQ0M0QjVCOEIzMjY5NkI4QzNDRjkA	f	\N
06d22675-a0ac-4474-b12d-b9043a9c8a85	Como é o nome da rua do Sr ? aqui deu que o cep é geral \n	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:24:19.306	\N	\N	MODEL	sent	text	\N	f	\N
b213ed4e-90b8-40a2-a063-0f204c5c0281	Rua João Sebastião de Amorim  634	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:27:39.058	\N	\N	USER	read	text	wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUNCNDAzMEUzNkJFNTdGNDJGRkU0NjU2NEY1M0Q1Q0YA	f	\N
6b2ed85d-af74-4b3a-b3b0-57e613a4cbad	audio-1765547305281.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:48:34.638	https://portfolioalex.com.br/boot-vendas/d7ee0aed-8e10-4dfd-88ea-2c454bfbe3a4-audio-1765547305281.webm	audio/webm	MODEL	sent	audio	\N	f	\N
7308ed39-93b8-45d8-b538-d1f74a386f0d	Olá	e783acd3-892b-4032-bafd-b0d0807ece93	2026-03-24 00:10:43.483	\N	\N	USER	read	text	wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzRGREQ5NzUxQjkzMTVDM0FFRTE1N0M2NjUzQkMyAA==	f	\N
67e5bcde-fa5e-4487-aa49-9f4c1fd94e7f	audio-1765547399151.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:50:11.806	https://portfolioalex.com.br/boot-vendas/6186297e-ba41-4714-b429-51f8e3536a7b-audio-1765547399151.webm	audio/webm	MODEL	sent	audio	\N	f	\N
c76987e7-8a45-4c17-8d78-b3eeb8f1e3b5	audio-1765547450700.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:51:00.04	https://portfolioalex.com.br/boot-vendas/edb51f4b-7838-445e-bf50-b237a923c017-audio-1765547450700.webm	audio/webm	MODEL	sent	audio	\N	f	\N
600f5153-a769-4343-b558-dd31e751298a	audio-1765547571594.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:53:08.317	https://portfolioalex.com.br/boot-vendas/c89782c8-70d9-4486-87c4-2084498746d3-audio-1765547571594.webm	audio/webm	MODEL	sent	audio	\N	f	\N
bae39ee6-c35b-4e85-b7df-19ab3575c6b0	prova 1.png	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:54:14.87	https://portfolioalex.com.br/boot-vendas/d132cdf3-f77a-47b2-be23-c2c2d62ee88d-prova_1.png	image/png	MODEL	sent	image	\N	f	\N
fd34850c-e04a-4f54-9eb3-95d3acc23a20	prova 2.png	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:54:23.68	https://portfolioalex.com.br/boot-vendas/3d8aadf3-d774-4e4c-81ad-1e6187a7042e-prova_2.png	image/png	MODEL	sent	image	\N	f	\N
9caade10-e955-4b8e-85f4-a631eea7da1c	Isso	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:54:29.695	\N	\N	USER	read	text	wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUM1Q0M3ODVDRjM4MUMyMjBENzg3NkNDRjUyRDZEMEMA	f	\N
4ea3a9e1-9bac-438d-9a8b-66ac173cbbf6	audio-1765547685925.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:54:51.494	https://portfolioalex.com.br/boot-vendas/250ff780-9dd1-4c77-925d-45b176e252bc-audio-1765547685925.webm	audio/webm	MODEL	sent	audio	\N	f	\N
407950e1-997f-45ec-94fe-373927404bcd	https://pay.kiwify.com.br/P7F8Dr1?afid=YCbuoUi3	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:55:17.652	\N	\N	MODEL	sent	text	\N	f	\N
76d4377a-c58d-4271-8da2-327936ce8847	audio-1765547757936.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:56:06.459	https://portfolioalex.com.br/boot-vendas/713042ba-aaec-4bcf-bbf9-d32d79be13e8-audio-1765547757936.webm	audio/webm	MODEL	sent	audio	\N	f	\N
c522c232-1d74-4c9e-b955-0bb8c11a5024	audio-1765547825468.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 13:57:13.172	https://portfolioalex.com.br/boot-vendas/3a0dc67d-26f5-4ad4-8b06-65fa4b590efb-audio-1765547825468.webm	audio/webm	MODEL	sent	audio	\N	f	\N
4de9b52a-40f1-4c47-8174-b2169a9939c5	audio-1765548069788.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 14:01:16.486	https://portfolioalex.com.br/boot-vendas/e4c15f2e-70f3-48e4-8a5c-44573a93489a-audio-1765548069788.webm	audio/webm	MODEL	sent	audio	\N	f	\N
cc332c24-b589-4015-b321-2d368de5c688	Me diz aqui o Sr vai querer seguir com o pagamento pela kiwifi ? 	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 14:39:08.428	\N	\N	MODEL	sent	text	\N	f	\N
13e61fe8-6435-40a4-a75d-622793275069	Essas são as cidades de Minas que eles estão fazendo pagamento na entrega: \n\nBelo Horizonte\nIbirité\nSabará\nSanta Luzia\nBetim\nContagem\nDivinópolis\nCarmo do Cajuru\nIgaratinga\nPará de Minas\nNova Serrana\nJuatuba\nMateus Leme\nItaúna	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 14:40:23.651	\N	\N	MODEL	sent	text	\N	f	\N
dcdfb7a7-fc1e-422c-9111-25896701754f	A kiwifi é a plataforma mais segura do Brasil para pagamentos, pode ficar tranquilo e o Sr tem 30 dias de garantia para receber o dinheiro de volta sem complicação 	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 14:41:42.664	\N	\N	MODEL	sent	text	\N	f	\N
628fdfcd-7f11-4a57-9c7d-ec4fb1e2959e	Se precisar de ajuda para preecher o link pode me chamar aqui 	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 14:42:08.235	\N	\N	MODEL	sent	text	\N	f	\N
a6a28de0-2ff9-4ddd-b71d-2365a8f17191	https://pay.kiwify.com.br/P7F8Dr1?afid=YCbuoUi3\n	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 14:42:41.451	\N	\N	MODEL	sent	text	\N	f	\N
8f56f08e-bc3d-4096-8df1-cdccd6035b13	audio-1765571103452.webm	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-12 20:25:17.601	https://portfolioalex.com.br/boot-vendas/c62ff756-3eff-494d-87ef-af5467a83a98-audio-1765571103452.webm	audio/webm	MODEL	sent	audio	\N	f	\N
0cd375f6-d288-463e-9c27-c6373faea727	🥹oi	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 00:50:36.335	\N	\N	USER	read	text	wamid.HBgMNTU5MTg2MTY1MjU3FQIAEhggQUMxODQwMzYzNUZBRTZGODJFQTZBNjI5RDQyNDJCRDEA	f	\N
87346a45-c646-44a8-b4ba-e805387a7d3f	Oi	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 00:51:24.528	\N	\N	USER	read	text	wamid.HBgMNTU5MTg2MTY1MjU3FQIAEhggQUM4MzczMUQ1MzJFNDA5RTAwN0U0QTg0Q0NCNzAxQjMA	f	\N
cfecab7b-360f-4d12-bfa2-ce155e2483eb	Boa noite, Tudo bem por ai ? 	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 00:51:52.428	\N	\N	MODEL	sent	text	\N	f	\N
83c14f70-2cea-4f0e-a681-4f8c0d03d3ac	Meu nome é Alex, vou fazer seu atendimento sobre o Martelo V8	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 00:52:33.872	\N	\N	MODEL	sent	text	\N	f	\N
ca53d706-aa25-4a94-a0bc-18ea65c4370c	audio-1-funil-inicial- (1).mp3	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 00:53:32.955	https://portfolioalex.com.br/boot-vendas/23b907de-a398-4d50-a950-afa27d385ba9-audio-1-funil-inicial-_(1).mp3	audio/mpeg	MODEL	sent	audio	\N	f	\N
9ce2de92-b024-46a6-969f-8b2527e9be11	🤝 Pode falar tranquilo, o sigilo aqui é total. E lembrando: Pagamento só na Entrega!\n	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 00:54:27.773	\N	\N	MODEL	sent	text	\N	f	\N
5c582eb3-ce9c-434a-ba36-0481940bd518	audio-2-funil-inicial- (1).mp3	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 00:54:40.532	https://portfolioalex.com.br/boot-vendas/2cae53c9-bee8-44d2-bbda-171c8ef548a4-audio-2-funil-inicial-_(1).mp3	audio/mpeg	MODEL	sent	audio	\N	f	\N
d3813502-a8f0-499d-9963-c947579be904	audio-3-funil-inicial- (1).mp3	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 00:55:59.88	https://portfolioalex.com.br/boot-vendas/d988b899-de0c-4201-8cdc-458a1f879abb-audio-3-funil-inicial-_(1).mp3	audio/mpeg	MODEL	sent	audio	\N	f	\N
ce45e5b6-5898-4c9f-be48-482b7f2ee7fe	Pra eu te ajudar, me diz o que incomoda mais hoje:\n\n1️⃣ Firmeza (Não sobe ou fica mole no meio)\n\n2️⃣ Tempo (Acaba rápido demais / Precoce)\nDigita o número ou me conta aqui 👇	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 00:56:14.116	\N	\N	MODEL	sent	text	\N	f	\N
09da8e85-6454-4c41-8b27-9d12ea3e6d67	[audio recebido]	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 01:19:05.395	https://portfolioalex.com.br/boot-vendas/f0027d3f-3c8e-46ec-8d42-7c50f8606a61-7caa0834-f8b1-4d7e-b96f-a8139d03b49f-1765588744917-received.ogg	audio/ogg	USER	read	audio	wamid.HBgMNTU5MTg2MTY1MjU3FQIAEhggQUM2QTA4RkExMjQyMTA1OEU3MTk1NUQ0Mjk3QTZGOEUA	f	\N
9582456f-9e6d-493b-9cb9-9c6632532f9a	imagem produto.png	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 01:26:43.639	https://portfolioalex.com.br/boot-vendas/4eb2b298-aaa9-435a-9221-96d531804cd3-imagem_produto.png	image/png	MODEL	sent	image	\N	f	\N
b4824f67-763b-49f4-a418-20662308f60d	Essa é a embalagem do nosso produto	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 01:27:13.357	\N	\N	MODEL	sent	text	\N	f	\N
0b85f708-b2be-4a52-a39b-5a43c3ee682b	d9cfbc7e-5701-4e17-ac93-b71128c730bc-audio-1765540024007.mp3	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 01:29:01.242	https://portfolioalex.com.br/boot-vendas/56c41b0e-ba8a-4c78-a61b-493351c103bf-d9cfbc7e-5701-4e17-ac93-b71128c730bc-audio-1765540024007.mp3	audio/mpeg	MODEL	sent	audio	\N	f	\N
e1daeafb-5d4d-4d72-b53a-e79b0255bfce	oi	e783acd3-892b-4032-bafd-b0d0807ece93	2026-03-24 00:10:56.312	\N	\N	MODEL	sent	text	\N	f	\N
7bed30ce-7766-47cc-9186-d64f83f7c1b1	De 3 a 5 dias o Sr já começa a sentir o efeito do tratamento elevando o tempo de duração na cama e fazendo ter um ereção firme e duradoura e ainda com o uso diário o Sr vai ter o *aumento* no tamanho e *engrossar* o pênis isso é um baita bônus não é ?	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 01:32:34.029	\N	\N	MODEL	sent	text	\N	f	\N
ce096210-4179-4f03-8332-4af5e7ca2456	audio-1765589822381.webm	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 01:37:25.581	https://portfolioalex.com.br/boot-vendas/bc893a07-8040-40a2-9d98-f03f9c577f99-audio-1765589822381.webm	audio/webm	MODEL	sent	audio	\N	f	\N
a8cf736b-7a42-444c-bc58-125132ddc3c4	Só me diz aqui se o Sr quer  começar com um tratamento mais curto para sentir o motor voltar a funcionar ou se já quer um tratamento mais completo.	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 01:38:37.876	\N	\N	MODEL	sent	text	\N	f	\N
8c026f47-13ee-4a07-8b46-a5239e9cfe09	E lembrando que o pagamento é somente na entrega 100% seguro, consigo entregar pro Sr em menos de 48hrs 	7caa0834-f8b1-4d7e-b96f-a8139d03b49f	2025-12-13 01:40:13.213	\N	\N	MODEL	sent	text	\N	f	\N
348731bb-29a4-4a38-be80-bde67cc70995	Bom dia meu amigo, tudo bem por aí ? 	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-13 13:07:50.816	\N	\N	MODEL	sent	text	\N	f	\N
7c79283f-6b4d-42b4-9fd5-a62d37028f96	Eu vi aqui que o Sr não chegou a finalizar a compra pelo link seguro da kiwifi que te mandei 	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-13 13:09:12.05	\N	\N	MODEL	sent	text	\N	f	\N
e9368876-024a-4669-b11f-2781d7c6b2e7	O Sr vai deixar de fazer o tratamento ou só não teve tempo mesmo ? 	2d31e251-75da-4bec-95f1-2cde37fa9293	2025-12-13 13:10:01.422	\N	\N	MODEL	sent	text	\N	f	\N
2245ade9-d031-4dd3-8f43-9c65ea4a0d53	[video recebido]	4e225d4c-0221-4a28-a461-8bcdaabad5e4	2025-12-21 09:21:19.626	https://portfolioalex.com.br/boot-vendas/295a99e1-3c18-4bf8-b47c-d626847899b0-4e225d4c-0221-4a28-a461-8bcdaabad5e4-1766308878593-received.mp4	video/mp4	USER	read	video	wamid.HBgNNTUxMTk2Njg1MDEzNBUCABIYIEFDRDYyN0VDRTM1OEI0MzdCRjk5RjRBOUVEMjA5NDlFAA==	f	\N
9e9a5b5c-93b8-4420-b9dc-2114518ba36b	Oi	e783acd3-892b-4032-bafd-b0d0807ece93	2026-03-24 00:12:03.545	\N	\N	USER	read	text	wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDI1MTNDNDI1QjA5QTY5MUE2QUE3OTFBQTA4NUJCAA==	f	\N
9e52f989-f6bd-4b59-b2dd-b7c23d63fce6	ola	e783acd3-892b-4032-bafd-b0d0807ece93	2026-03-24 00:12:18.203	\N	\N	MODEL	sent	text	\N	f	\N
ed65625c-5570-4c75-88fe-b1b3f27f236c	teste	bcf3ee50-8ce3-4e1b-a72e-522ed55167eb	2026-03-24 01:48:35.259	https://portfolioalex.com.br/boot-vendas/9f0ed50a-3dfd-41a5-9f91-3c2f8e7d0d1e-AutomaÃ§Ã£o_de_WhatsApp_moderna_e_vibrante.png	\N	MODEL	sent	interactive	\N	f	\N
72613091-35d7-47fb-b2a6-e4823fdbef72	[Template: aviso_promcao_02]	bcf3ee50-8ce3-4e1b-a72e-522ed55167eb	2026-03-03 12:21:15.579	\N	\N	MODEL	sent	template	\N	t	aviso_promcao_02
59f52a4a-1acf-4932-9a34-925581842922	[Template: aviso_promcao_02]	bcf3ee50-8ce3-4e1b-a72e-522ed55167eb	2026-02-07 23:49:16.836	\N	\N	MODEL	sent	template	\N	t	aviso_promcao_02
80ce1a54-7071-42db-a59a-d6ebe4d21fc5	Teste Imagem 	bcf3ee50-8ce3-4e1b-a72e-522ed55167eb	2026-02-07 23:51:10.871	https://portfolioalex.com.br/boot-vendas/a964aece-0f80-4a59-8261-42dc68f51c72-foto.png	\N	MODEL	sent	interactive	\N	f	\N
1f4f7b08-e25b-4d7d-bb98-6d8c49fd3f17	Oi	e783acd3-892b-4032-bafd-b0d0807ece93	2026-03-21 23:49:04.25	\N	\N	USER	read	text	wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkUzREZGNjJBNzg1M0QzNDhCQUM5NzU4OUVGQ0JEAA==	f	\N
89d5d85c-1317-4a56-adf8-6552b174ac9b	Oie	bcf3ee50-8ce3-4e1b-a72e-522ed55167eb	2026-02-07 23:53:01.137	\N	\N	USER	read	text	wamid.HBgNNTUxNzk5NjU2NjA1NhUCABIYIEE1NzlDQTEzQzI2QjYyQzBCMEY5NzlGMjQ4OUM2RTYxAA==	f	\N
4cb4cb54-05a0-4c00-9ac5-3b11cdd90db3	Teste Pdf 	bcf3ee50-8ce3-4e1b-a72e-522ed55167eb	2026-02-07 23:53:48.624	https://portfolioalex.com.br/boot-vendas/2e30bf06-434f-412f-aef6-ed9a592532c0-pdf.pdf	\N	MODEL	sent	interactive	\N	f	\N
7643abe1-a683-4076-b8d7-a191e0bfe8be	oi	e783acd3-892b-4032-bafd-b0d0807ece93	2026-03-21 23:54:14.995	\N	\N	MODEL	sent	text	\N	f	\N
edd56771-ba98-400b-ae1a-8dfc65873aef	teste	bcf3ee50-8ce3-4e1b-a72e-522ed55167eb	2026-02-07 23:58:13.877	https://portfolioalex.com.br/boot-vendas/32b01799-74b9-45af-adb3-28b5eb543d3c-depoimento01.mp4	\N	MODEL	sent	video	\N	f	\N
7a0eb7ec-236b-44f3-b516-cf3b3b6dedf4	[Template: aviso_promcao_02]	bcf3ee50-8ce3-4e1b-a72e-522ed55167eb	2026-03-03 13:15:36.911	\N	\N	MODEL	sent	template	\N	t	aviso_promcao_02
dc145138-39cb-4670-80ac-7ce120f16769	[Template: aviso_promcao_02]	bcf3ee50-8ce3-4e1b-a72e-522ed55167eb	2026-03-03 13:16:48.126	\N	\N	MODEL	sent	template	\N	t	aviso_promcao_02
f4998773-a508-4d42-ae42-20cac7f955cc	oi	e783acd3-892b-4032-bafd-b0d0807ece93	2026-03-22 00:05:35.549	\N	\N	MODEL	sent	text	\N	f	\N
1a7468fa-6ebf-4e1f-92cb-547a19033c7f	👍🏻	bcf3ee50-8ce3-4e1b-a72e-522ed55167eb	2026-02-07 23:54:21.205	\N	\N	USER	read	text	wamid.HBgNNTUxNzk5NjU2NjA1NhUCABIYIEE1NjNCRTRBNjJERjFBQkEzRjE0MDAyQUU3MkU3MDE0AA==	f	\N
e48ede5a-c428-487f-b70e-1749042f140c	Oi, tudo bem ?	112311a3-71f1-451f-9410-aa09cf687f04	2026-03-30 01:39:17.911	\N	\N	USER	read	text	wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0NGQjY4REE2RTVCMjc4OEFBOEMwRUJBOTgzRjZCAA==	f	\N
67a4b99b-57f2-4261-ac4f-1a2bf8c99b61	tudo ótimo, e com você?	112311a3-71f1-451f-9410-aa09cf687f04	2026-03-30 01:39:49.018	\N	\N	MODEL	sent	text	\N	f	\N
271ae898-401a-4f19-ad4e-b13927441bba	[Template: aviso_promcao_02]	bcf3ee50-8ce3-4e1b-a72e-522ed55167eb	2026-03-03 13:16:22.241	\N	\N	MODEL	sent	template	\N	t	aviso_promcao_02
1c9768a7-5526-4529-ae7e-03bee4b8efc5	oi	e783acd3-892b-4032-bafd-b0d0807ece93	2026-03-22 00:06:58.382	\N	\N	MODEL	sent	text	\N	f	\N
2ecce638-86c3-4422-8fb2-7dd2a3dc0c5a	Teste video 	bcf3ee50-8ce3-4e1b-a72e-522ed55167eb	2026-02-07 23:55:08.245	https://portfolioalex.com.br/boot-vendas/22b07d09-a3fc-4b5d-8a03-6ed0d77deffa-mov_bbb.mp4	\N	MODEL	sent	video	\N	f	\N
\.


--
-- Data for Name: processed_messages; Type: TABLE DATA; Schema: public; Owner: ajsmartins
--

COPY public.processed_messages (wamid, "processedAt") FROM stdin;
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDgyN0Q5N0E4MUY0MUZENDY1MjY5MTkwNTMxQUNDAA==	2025-11-08 02:31:13.966
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDJGMjg5QTZEOTFEQTk4Q0U3M0NFQzQ2RkFDNDkyAA==	2025-11-08 02:41:28.74
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDI4MTVGRTY1NzREQ0M5RDlFMDIyMjgxOEYxOTg0AA==	2025-11-08 02:47:58.755
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODJFRUI5RUUyN0I0QzBCOTFGRjNFNDJDRkQ0QTE0AA==	2025-11-08 17:51:01.08
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDE3NUVGNTM4QTY4RUFCOUFBQjk0MEUyNEE5NjA0AA==	2025-11-08 17:51:59.346
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkRFRkFCMzk0ODFBMDc2QTM2RUM0MzJBNjUxMjFDAA==	2025-11-09 01:02:01.844
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkZCNzg2Mjc4MkZDQTA0NjJGRDREMEU0NkQxOTdEAA==	2025-11-09 01:22:26.402
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDN0NENTdCQjAyRUI5MkM2QzQxOEVFMDY1MkNBRDNDAA==	2025-11-09 01:28:27.534
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTU3NDRGMkY5REYzM0UxMUExRkU0MUZFQjMxMDY4AA==	2025-11-09 13:32:13.81
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjU0NzdBNENEMkE1NEE2QUE3Q0VDNzY0RTBDNTRGAA==	2025-11-09 13:50:39.831
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDBFODUxOTk1OEJDRTEyNzQ3OEFDM0RGRjhEQjFGAA==	2025-11-09 13:55:21.194
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTQzMEEwMTY5RDk1MzY4MTNCRTZGMTEyMThEREM4AA==	2025-11-09 13:58:29.161
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDEzOEM0RDAxN0JGMUNGRTkzQTNDMkNGQTExQjQwAA==	2025-11-09 21:20:16.585
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTFGMzM1RDRBNUFEMTk0NjQ0MTRDREM1OTQ2MzE1AA==	2025-11-09 21:24:31.005
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUQxOTY3NjNFQjdGMjMzMzc1M0QyQkJGNTRGMzM5AA==	2025-11-09 21:45:08.512
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTNBODAyOEQxMEJFRDgxMUQ0M0JDQzdFNUVEMDUyAA==	2025-11-09 22:04:40.059
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTE3Mzg1QkM5NDg4ODBGQTMyMENEMkVBMzZEMENCAA==	2025-11-10 01:50:23.674
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEVBNUYzOUYxMTk2QzlCRkJDNEEwQzcyRDM4QjczAA==	2025-11-15 01:49:20.713
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjEyMkM2MTcyREJEREMzQTdENzU5NDFDNDk3OTM2AA==	2025-11-15 02:49:14.568
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjI4MDhEOTZENTkyRTgwNDBDMUI2MzJDNDgwOTM5AA==	2025-11-15 02:53:02.113
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRThCODQzMTFDN0QxMEFBRkU3MUUwMTY1RTE3QjA3AA==	2025-11-15 02:53:36.168
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUYzNDI2Njc0NkRGMDYxM0Q2M0I3RjM5OEI3QjUyAA==	2025-11-15 03:08:02.526
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTUyMjdGRkE1MDVEQjQ3ODBEQkI2MUEyODgxNzhFAA==	2025-11-16 02:27:22.084
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODAxRUU5RTc5NTAwMEQ5OEVGODRGMjlFMTRERTdBAA==	2025-11-16 02:43:18.606
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDVCQjY0RTFGNzQyQzgyOEVGNEE5NUU4RDEzQTBBAA==	2025-11-17 02:35:36.879
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNEVCQkQ2MzIxNEZGMUZFMDZFMTA0QUQyRjlGNzVGAA==	2025-11-17 02:36:30.564
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTNFNDI3NTNGNDNCMTBBMDJEQzQwRjI0ODBGMDE2AA==	2025-11-17 02:37:06.287
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDI3QThFNTgyMkYxQTc1QkYzODVGNEE3Q0M2MDZFAA==	2025-11-17 02:37:36.758
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjMyMUNEQjcyMUYxQTU4QzA3NkI1NTU4OUVCQTBEAA==	2025-11-17 02:41:30.441
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMkQ5Q0VDRTREOUU2NDc2NkYxN0ZGRjA0MzQ4NjU3AA==	2025-11-17 02:42:54.718
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDM4Mzg1OEExQ0UxRDY5QUQ2RkJBNDYzRDNEQjY1AA==	2025-11-21 01:50:20.735
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzlEMjQxMEMzMDM2NzNEQjA4MkFENUU2M0U1ODYxAA==	2025-11-21 01:52:10.908
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTcxMURCMDEwREMyQjJBQjk0MzNCNkRFOTFBNTEwAA==	2025-11-21 02:01:20.364
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTMzM0M1QTNFQzgwNDgwMkI0Qzc2MTQ3Njc1OTAyAA==	2025-11-21 02:02:14.324
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzBCMEI3OTc4MDFEMkNCNTIxMDI1MzM1ODkxRkZFAA==	2025-11-21 02:15:05.238
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTdFMEQ5RjJBOEQ3MDdCODYxRjcwMUVFOEU3OTg1AA==	2025-11-21 02:25:50.704
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjkxMUFBQzRGOTEwOTRGNENEQjM4QzI3N0Q0NTVDAA==	2025-11-21 02:31:55.883
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzg5RTREOUZGNkI1NzFDN0I3RDZFMjg2RDI4Qjg2AA==	2025-11-23 17:22:31.253
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEREODkyQzM2NzQ4RDNBNUZDNTJBMEYyN0RDMkYwAA==	2025-11-23 17:22:39.664
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzM5RTE4NkE3NjE3N0I5MUM5QzY4RTVCNTQyQ0I2AA==	2025-11-23 17:54:40.044
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTI5NjM0MUE4OTFBNEQ3MjYzQzZFMzRBMDI2NTQ4AA==	2025-11-23 17:55:54.612
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTRDNkVEOTNDRjY3QzY2OTQ3QjQ4NjI2ODU4RTBGAA==	2025-11-23 18:13:34.68
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDN0Q5QUJFNUM2M0UxOTAyMTlEQUM3RTgzOTRBNkM4AA==	2025-11-23 18:14:26.523
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDQwMUI5NzI3OUJGRTFBQkIzNEQ0RDZDRDU2NzgxAA==	2025-11-23 18:14:48.195
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkU1OTQyNUJBMUE1NDQyNzc0OUJGOTE1OUIxRDZDAA==	2025-11-23 18:28:15.057
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjI0NTA1Q0ZCQjM1MkNDODIxOEQzQjQ0QzY1NDE4AA==	2025-11-23 18:28:33.433
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjRFRTI3MDMzQjQ1NEU0QzkyNDY2NEMwRkI2NjhCAA==	2025-11-23 18:41:36.519
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTQ1RDNBQTQ0NTI0MjM5RERFQjk0ODU2QkUwMTRCAA==	2025-11-23 19:00:10.085
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUM0ODcyMjlGNEM4MUI1RkI5QTFEMzc3OEJDOEFGAA==	2025-11-24 00:41:47.116
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTI5M0RCMDZCM0E4OTlEQTAwMTk4RkNEREJFQkQ4AA==	2025-11-24 00:46:50.296
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUZBMDhBOUY3RTMyODFERTJEN0UxRTI1MTdDMDc4AA==	2025-11-24 00:48:14.359
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkZDRTY3MUQyRjQ3OUVEQkZBRjg0OTU4MzE4MTUwAA==	2025-11-24 11:28:13.778
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUVENzY3ODM1MDhCNDlBQjhDQjMxQzdGREYyQTBCAA==	2025-11-24 11:29:55.846
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTBFOTE3NTY2ODQ3QTI0RDU4NTczODNCRkEwRUQ1AA==	2025-11-24 12:07:10.619
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjg2QjAwQ0I4OTQzNjFCQjM3NkQ5MjVEMTFDQjRGAA==	2025-11-24 12:07:16.406
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMkJBQjMyRTFCMkQyNzE3QTgyOUQwNEYwQ0E5QzVBAA==	2025-11-24 12:07:21.303
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjEwODMxRjY3QzFERDBENTE2NTQwQjVBNUI2MjhEAA==	2025-11-24 12:08:26.5
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTZGMkJENjc3REVBOTVGMDUwOEEwNDQ2MDY5MUVGAA==	2025-11-24 12:08:32.884
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTFGNDQ0MDg3Qjk4MkIxNjZGMEJFNjI5QUJBRUNGAA==	2025-11-24 12:08:46.077
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzZCNDE0RjAzNEYyMzNEMjFBMkY3RTg2MDQ2QTJEAA==	2025-11-24 12:09:50.433
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDA3MUY1M0RCNDQyMEE2MDFDMjk2MDIxNzE1ODFDAA==	2025-11-24 12:09:56.923
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0FDM0VBNkY3RUU2RkY4QjcwRDY1QTk1Q0REMUY4AA==	2025-11-24 12:10:08.778
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTdFMUYwMUY0OTI5QzBCQjgwMTM1N0UyMjFGNDI2AA==	2025-11-24 12:10:49.445
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEQwMEYwMjVCQzBGMTgwQjdBQjE5MzhBQkE2QTlGAA==	2025-11-24 12:10:49.826
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjc2MkUxNERBNUVDQ0U1QkY1MUJCNDU4RkIzNkMzAA==	2025-11-24 12:10:50.536
wamid.HBgNNTUxMTk5OTkxMDYyMRUCABIYEkY5QTM5MTEzNUNBQThGOEFFQgA=	2025-12-24 12:20:06.632
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDJDMjkwNzA0Q0M1NjVBMzc3REM3RjNGQjNBOUUwAA==	2025-11-24 12:11:45.093
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEJCQjQyNzI0RDZGNjkxMUI4MkYwNDNFMDY1REE3AA==	2025-11-24 12:12:33.286
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMkI4NTMzQ0Q2Njg5MDc3RjNEMTJFNENBMTQxMEI1AA==	2025-11-24 12:13:36.348
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjNBNTk4RDU2N0FCRDc1Mjk0RTI4Q0U5MDhEMzZFAA==	2025-11-24 13:30:12.755
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDE1NTAwOUY4Njc1RDE5NERGMjY3MDk4RTY3NDk1AA==	2025-11-24 13:32:03.589
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMkU5NDc4MDkzMDU3OTQ5MEQ5NzEyRjQ2REE0REJEAA==	2025-11-25 18:14:34.82
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTI4NEE2MEYwNEYyNUNFNDY5RDRENDE1QjgxQkYwAA==	2025-11-26 01:14:34.711
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUZCRkUzMjVBNjJGMkJGNTQyMDk2ODlCRUQyNjU2AA==	2025-11-26 01:14:42.353
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEEwQzQ5NTVCNDQxMTVFODQ5QkE1RUZDMjBBMzRCAA==	2025-11-26 02:15:15.058
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzMwOEJEODg3QUFBMUQ5RkVDNzEyRTA3MDE1ODNFAA==	2025-11-26 02:29:37.455
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjEyMTJFRTk5OUFGQjFDRUQ2OEU2Q0RCMkIwMEQyAA==	2025-11-26 03:23:31.707
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDVENjZCQTE1QzVDQTZBRTY1QkEwNEVFNEU1N0M3AA==	2025-11-26 12:23:28.393
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNEFGQzRFRjQ2RTRFNDc5MDFFAA==	2025-11-29 00:22:44.917
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOERGMTI1MTU5OTVGQjk4MjUwM0Q3RjFCRUQyMkVFAA==	2025-11-30 03:19:18.355
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjc2QTMwNjNERkI2MjdEMEJGMTYyMzM3MkU3NTdDAA==	2025-11-30 03:19:50.936
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkNCMTcxMkE1ODBBOUIxMEFFQjFBRUIyREY3NTgwAA==	2025-11-30 03:21:18.093
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMkQ0RUEzMTFEOUJEQjVEQUVBOEFENzU5NkNBNjBEAA==	2025-11-30 03:22:27.111
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzc5RjRBMjlCMjlCOEU5RkVGNjFCOUIwODREQTcxAA==	2025-11-30 03:33:49.616
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDREZFQTVBMThDQjE3QzUzNjcxOTA4MkQxRjY3OTNDAA==	2025-11-30 03:34:39.891
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTEwN0UwRjU1M0FBNEQ4QUE1QUZDMTk4QzE5OEYyAA==	2025-11-30 03:39:58.411
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDM2RjUwNzlBRjg4RjIyRkQ5NkNCMUNBNThENkJGAA==	2025-11-30 03:42:09.082
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTkwRDdEM0Y5QzE1NEFERjM0NTU4ODRGNzEwNzE2AA==	2025-11-30 03:49:24.059
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjJGMUM2RkE2QzE1NDgzNDUxOTRFQjZGQTdGOEJFAA==	2025-11-30 03:51:09.395
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDE3MTcyOUFDNjE0RkEyRkQ3Njk5NTQ2QjFFOEFEAA==	2025-11-30 03:52:53.553
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjkzRjJGMTVENThBOTJEOTQzNTAzOUFFQTQ1MjUzAA==	2025-11-30 03:53:45.956
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDk0NDZCNjg1MEI4MTY0NUE1NEYyMUQzN0M1QjNCAA==	2025-11-30 03:54:26.572
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOUFCRTE5QUMwOTQyOEQ4RkYwMEQ1MDQxMjgyODg2AA==	2025-11-30 04:03:42.462
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDMyNEMwMkQzRDhDRUM2MjdFQzZBQUUyQkEzMkIyAA==	2025-11-30 04:26:44.378
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTRBMjM2RkVDNDc3QjE2NTEyM0Q5N0IyMEQ4OTZDAA==	2025-11-30 04:36:40.669
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTBDNTc5QTIyRjRGMUJBRUJBQTExQjQ3MkM3NzI0AA==	2025-11-30 04:50:26.194
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTc3ODU4Nzk5RDk3MjE2OEE5NTM4REZCNkM3MEQzAA==	2025-11-30 04:58:04.918
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUI0QTU2QzE2MUIzMEQyNDYwQzg1NDc5OTM3MDE1AA==	2025-11-30 04:59:28.319
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzAzMDMxQ0JFNkVBMjYyNDMyNjIxNTY0M0UwOUFCAA==	2025-11-30 18:19:35.25
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzdFMTg4REQ3OTRGRjhENEE3MzIyNTk4MzRGMjBBAA==	2025-11-30 18:41:38.238
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDQ0QkJDMEQwODAyNzY0MkZEOUZBQTcwMkI0QjhCAA==	2025-11-30 18:56:26.581
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTc2NEE4QTU0OEU4OUZGNkFDQUU2RTdGQTk1MTVDAA==	2025-12-01 00:12:31.378
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjMwQzExRjc0NzAyQUQ0OTQ2N0U3RkI1RTIxQUMxAA==	2025-12-01 00:24:28.925
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDU4OUY2QjQ0OEYyMDlERjZFQTI2MTMyOTMwMDA5AA==	2025-12-01 00:26:57.122
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDRGMTk5MURCOThBODg3RjIwRTI1QTZBRTAxREMwAA==	2025-12-01 00:30:09.739
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjQ2QjlEMUZDRjU5MDA1Qjk5MjBDNzkyRERBN0Q1AA==	2025-12-01 00:59:28.366
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzYzMThBMjlDRjk0RjVFNjBDMjYxMzhDRjJCN0JEAA==	2025-12-01 01:03:22.21
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTQ2NEE2MDlCNzgyNDQ1NzQ5OUIyRkQyMjMxOUVGAA==	2025-12-01 01:04:59.716
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTFDMTNBNTlBRkM5NUNGMDNGOUUwNzk3M0M2M0YxAA==	2025-12-01 01:22:56.59
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzc1MzE0RDFBOUE5RTQ3MjExNjFBREEzNzcyQUMwAA==	2025-12-01 01:24:06.983
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTA0RUFERDhFQTFBREQ2OTE3QzQzNkMzMEQwOENGAA==	2025-12-01 01:25:50.249
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEMxMTNBOTJBNUMwN0ZDQUM5NEY1MTYzRDY0RTYxAA==	2025-12-01 01:28:07.899
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDNFOTJFNUU3RDkyNjBBQTY0N0QxODA1NDVBRjU3AA==	2025-12-01 01:30:32.881
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGOEZEQzU5NEZERjBFN0ZDQzRGAA==	2025-12-01 02:07:42.366
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGRkEzNDQ0Nzk1RDIwRTMxNTQzAA==	2025-12-01 02:08:28.175
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGRjFCOEMxMDQ2MTkwQ0U5OTYzAA==	2025-12-01 02:09:09.048
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQjFENkIxM0QxNjRGN0RBMkM0AA==	2025-12-01 02:10:28.502
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNUZCNjdCMkQ5MjM0MTgyQUVCAA==	2025-12-01 02:11:49.904
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGOTFEMjk5RkJEMDk5NUI1OUMwAA==	2025-12-01 02:16:05.542
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNDAwM0IyNDg2M0M3NDY2RDE2AA==	2025-12-01 02:16:46.065
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMThDMjdEN0M2OUU3QjVBRkFCAA==	2025-12-01 02:17:35.223
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNzk1RkU1OEU1OUJCRkVDQTc3AA==	2025-12-01 02:18:12.338
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDI1ODVEQkM2MTQxOTE2ODQ0NUMxREE2QzgxM0RBAA==	2025-12-01 08:51:24.766
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTZBNzAzQkE4RDU3NkFCMDFEOUYyRkVCRDUxOUNEAA==	2025-12-01 14:25:38.028
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzNBMEY2NTM5NUE2MDU2QUNEQUEyRkQ1QUEyRDc0AA==	2025-12-01 14:27:21.399
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzU3RjM2OTM4NThGOUZFREFCQzkwQjkwMTlDNDJCAA==	2025-12-01 18:24:05.518
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDQwM0UxOTM1RjZCNTY3MzBENUE3NkVDMURDRENFAA==	2025-12-01 18:50:00
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjkzMTU1Q0JBODczMkEzNUQxREEzOUVBNDA1NDRFAA==	2025-12-01 18:50:34.526
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTYxQUU5RTMwMjk0NjRCOUVBQzEwMEVFNzA5QzY4AA==	2025-12-01 20:08:18.577
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTgwNDFCNjJFQjIwNDFGQUE5NDdCMjJCNzU5RDZBAA==	2025-12-01 20:08:58.829
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkExODlGNTM2NzcxMDk1NkE0RTE2REZGRUExNjIyAA==	2025-12-01 23:52:07.288
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzRCMTRCQTMzMEM2OUQxNkEzODExQjk3MTAxMDVCAA==	2025-12-02 02:45:52.375
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTcxMDI4REJGMUQ5NDREQ0RCNkI0RUY1MTU3Njc5AA==	2025-12-02 02:48:10.309
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkEwNjI4NzdGMzBGMUM4QkMzMEYxNzlFNjRFRjhEAA==	2025-12-02 02:50:17.494
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUVFMEQ4Nzg4OTUxQzlCNUJFMjJBMTM4QTE5MzU0AA==	2025-12-02 13:29:02.282
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkFDODI1MUU5N0ZCNDkxQUIxMTEwRTZCQTg4NkE5AA==	2025-12-02 18:50:26.077
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDN0U2Mjc0QUE5RkNGRDM5QzY1NTM3QjQ1MUYwMjI4AA==	2025-12-02 18:51:11.374
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUQ1NzJDRkQ3NERFRTYxOEJGOTYwMUM4ODhFNUJGAA==	2025-12-02 18:52:13.508
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTVFQjQwNDBCQzY4NEU0RTFGRjMxRkQ5ODk5M0Y3AA==	2025-12-02 19:02:36.794
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjc4QURFN0EzMDkzQzFFN0I0QzQwMDA1MzQwMjNEAA==	2025-12-02 19:05:25.127
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEYyRTUwMkRCQzA3MDE4RTI4RTQwQjI4MjJBNzMzAA==	2025-12-02 19:09:31.239
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTVEOURDRTFDRUNDMjJFQUE2RDVENTQ2QjdBNUMzAA==	2025-12-02 21:26:32.743
wamid.HBgMNTU2MjkzODg3NjExFQIAEhggQUNCQzY0NTk5QkEwNUQzQzY5NDU2MEFGMEMyQUM5QjcA	2025-12-02 22:08:47.633
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDRjlGRjI5RUU5MkExRkZFQzYyQkJDMzU1NEM3NTM2AA==	2025-12-02 22:53:18.46
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDRUQ1N0I4QkNFMjc0Mjc5Q0Q3RjE2NDE4NUFEMTI0AA==	2025-12-02 22:53:37.612
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDNTIzRTVCRTY0NDA3NzZBNjA2NjQ5Q0U3RjUyNUIwAA==	2025-12-02 22:54:18.138
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDNDAxRjI5NTQ4NUI1NzVFQjAyNjBDQ0E2OTY0ODE5AA==	2025-12-02 22:54:59.636
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDRDUxNDBFRDAxREM1NDRBMzVGQjQzQ0MzMkY5Qjg0AA==	2025-12-02 22:55:43.905
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDNTg4RDQ5NUZDRkJCNkRGRDMwQzg5RDQ3MjEwQTIwAA==	2025-12-02 22:56:31.29
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDOTQ5Qzg4QUMyM0Q5RkE4NTYzMENFRUE4M0RBOEI4AA==	2025-12-02 22:57:18.107
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDNUE3QzJDNUUzNTI1QkFEQjJDODFDNjJDQTg2Rjc4AA==	2025-12-02 22:57:51.953
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDNzM3MjNBMDBGQkEyMzg0NEY3NTdCMENDMjMwNjdFAA==	2025-12-02 22:57:53.689
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDOEM1NEQ3NzUwMEVCRUUzNDM4OEYzMTE5NEQ0MjFBAA==	2025-12-02 22:58:18.927
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDNTNCQTIyNUU2MzQxOUQ4OEEwRThBMTVGRDg4MDFCAA==	2025-12-02 22:58:43.76
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDMTY3QTFGMjVGM0Y5ODMwNTEyOTY1MDc3OThCOTNGAA==	2025-12-02 22:59:38.094
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDN0E4NEIxRUJDMjJBRTNEMjgwOEY2NDYxNzc1NjdBAA==	2025-12-02 22:59:52.903
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDNERGRDU0ODQ5QTRDOEQ4MTU5QTM5M0NCRDBDQjc4AA==	2025-12-02 23:00:14.174
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDQzI0RUY2NDJDRDQ5NEE2MTY1MUFBRUE2QjQxQzlEAA==	2025-12-02 23:00:26.752
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDMkMzRjI3NzUxNEM4RUNFQzkzRTg1OUJFN0VFNDJBAA==	2025-12-02 23:00:51.398
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDRjEyRURENzVDODc0RkZERDMyMzgwMDVCOTQ1RDc4AA==	2025-12-02 23:01:40.41
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDMDE4NzE1OEZBNjNENzg0NzNFQzI3OTVEMUJEODk2AA==	2025-12-02 23:03:35.846
wamid.HBgMNTU4NTg2NzUyMzc5FQIAEhggQUM2NTg1QTY2OUQyNUY4MkZEQTRGNTgwNDMzQTY1NjgA	2025-12-02 23:44:39.465
wamid.HBgMNTU2MjkzODg3NjExFQIAEhggQUMwMDdBM0Y5ODM3QjBFMzVDRUI3QTdDRjVFRDc0NUUA	2025-12-03 00:20:31.334
wamid.HBgMNTU2MjkzODg3NjExFQIAEhggQUNCNTREOUY2MkRCNEExMzUyREQ1MzYwM0IyMjczNTYA	2025-12-03 00:36:08.382
wamid.HBgMNTU4NTg4MjYyNjU5FQIAEhggQUNEMzU0Qzg0NjU0NEJCMUUwQ0ZCQjY3RDUxRDg3ODYA	2025-12-03 00:49:11.907
wamid.HBgNNTUxOTk4OTc4NjQ5MhUCABIYFDNBRTk1RDM3RTcxRDhEQjk3QTQyAA==	2025-12-03 00:49:40.096
wamid.HBgMNTU4NTg4MjYyNjU5FQIAEhggQUM5MkEwNUJBQUNDMkE5MTc3RTkwM0M2RDJDMDcyMzgA	2025-12-03 00:49:52.399
wamid.HBgMNTU4NTg4MjYyNjU5FQIAEhggQUMyNjc0MDc2NTk5NUNCNkMzNkJGNTlFNjQ0OTRBRjkA	2025-12-03 00:50:35.556
wamid.HBgNNTUxOTk4OTc4NjQ5MhUCABIYFDNBOEJBREE1MERGQjMxNkEzMTM1AA==	2025-12-03 00:51:30.399
wamid.HBgNNTUxOTk4OTc4NjQ5MhUCABIYFDNBMTM2M0E2ODkyMzVFMzEzREI2AA==	2025-12-03 00:53:26.705
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDM2MDU3OTIxNTFDMTMxQzc2MUJGQ0E2RUE5NENFAA==	2025-12-03 01:29:28.904
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODNDRjc5MDMwQjZCMDM1OEMyNTJGQ0U0OTI4RDkxAA==	2025-12-03 02:42:58.513
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEI3NDU0MTFBOTdCQjAwQjZDMEYzNDhBMjZDMDBDAA==	2025-12-03 02:44:44.815
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0RGQjYyODA3OEZGREE3QjQxQkM5QTFFMDVCMjc0AA==	2025-12-03 03:24:34.606
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGN0U3MEEyNUFCRkY2QUFCN0YxAA==	2025-12-03 03:57:30.254
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNDY1MDkwNTJDMUUyNDg3RDM5AA==	2025-12-03 03:58:36.861
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMERBREFCMEMwOUExNjExQjIxAA==	2025-12-03 03:59:06.415
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQTk1QjQ2NzEzODBFREE0MUI5AA==	2025-12-03 03:59:51.128
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNzEzNEE4OTIwMDkwMUNDOUQ5AA==	2025-12-03 04:01:45.761
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNEEwRjFGMDhBQjg4RUE0RjU5AA==	2025-12-03 04:02:49.837
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQkQzRUVFMTVEODY0NjgxQzU2AA==	2025-12-03 04:13:41.732
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMDA2NDQ2RTM4OUMwNzRGOEU5AA==	2025-12-03 04:16:21.868
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGRjA1MThBRDZGRjY2ODYwNjUxAA==	2025-12-03 04:18:33.082
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGRDgyQzFGNDM3ODlBOURBODg1AA==	2025-12-03 04:19:33.187
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMTk0RkVENzNCMEEwNUQ5QjhCAA==	2025-12-03 04:52:39.263
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGRTlBNTk5MTgwNDZDOTQ5QTRFAA==	2025-12-03 04:52:51.531
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEYyRDFBNDQyNDRFNjNBNjM5RUI1MTE5N0QyNTM3AA==	2025-12-03 09:19:56.92
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0M4NjU3N0RBN0ZDQTcyN0QxNzkzQzgwRTUwRjlGAA==	2025-12-03 10:54:37.141
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODQ5NTBENDRDMEQ3QTA2MTM2NDIyMDE2MzcxMEU0AA==	2025-12-03 10:56:07.086
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMTlDNjY2N0UyNDcyMUE1NzFDAA==	2025-12-03 13:54:19.933
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDMEIzODZGRUEwQkM3RDYyQTZFMzc3OEUyN0U2QzczAA==	2025-12-03 14:45:12.668
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDNTdGNTM4QjIzQzA3NkVDQkRFRDI4NzczMDRGOERGAA==	2025-12-03 14:51:23.563
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDREZBRkZCQzA3MzUwODExNzVBRUI4REFFRTA4M0VGAA==	2025-12-03 14:51:26.126
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDMzZCMERFMEJCMTQ4OEVEOUQ2RURBRTNEQ0FCQTM3AA==	2025-12-03 14:52:41.621
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDRUJBNzVEMTg4QzVGRjA4NzVCMzg0NjFBNjFFRkMzAA==	2025-12-03 14:55:09.741
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDMDFDQzc0NTI3OEYxQzY0MjdEODI4ODg3RkUyODFBAA==	2025-12-03 14:58:26.56
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGREY4MzZEMDYxNEZBOTY0MTJFAA==	2025-12-03 15:00:01.002
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDOEFCMTIwODk3MzEzRTQ0MEY4MjE3MTE0RTJCRkU4AA==	2025-12-03 15:00:37.212
wamid.HBgMNTUzNzk5MzIzMTcyFQIAEhggQUM0RjQ4Q0VGRUM3Nzg5QUIyNkYwNkE1NEJGMDM1REEA	2025-12-03 15:57:54.706
wamid.HBgMNTUzNzk5MzIzMTcyFQIAEhggQUNEN0ZEQzlDRjkwRTFFQUQyQzc3OTQ5QkVFNkNCRkQA	2025-12-03 15:59:46.738
wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDNTQwRkJERUVFMDc2Q0EwRDM2MkZDRDUxRjE3Nzg5AA==	2025-12-03 17:00:44.584
wamid.HBgMNTU1MTgyMjQ2NjA0FQIAEhggQUNFMzQ2MTc2NzVGMTk3QzE3RUVBMkM4MDhFNjMzMEQA	2025-12-03 17:09:42.078
wamid.HBgMNTU1MTgyMjQ2NjA0FQIAEhggQUNDRUIxQTQyQkU1MDU1MjgyRTc0QUI5QzI4OEZFRDQA	2025-12-03 17:12:46.628
wamid.HBgMNTU2MTkxMTU3Nzk0FQIAEhggQUM4RDQxNDU0QzlCRkQ1MEVCQTM2RjY1RDk5NEZBQTIA	2025-12-03 18:30:17.126
wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDRTNCMEFBM0NEQTZGQkIyMkY4QkU3MEJDMzdCRjczAA==	2025-12-03 19:53:23.242
wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDN0E3MjY3OTBBNEI4QjZBNUU3RDhFNjg1NEI0N0RGAA==	2025-12-03 19:53:28.664
wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDNkVGRDA0MzNGRUU5RkZDMDlBMEE2OUI4RjY3QTZBAA==	2025-12-03 19:54:00.871
wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDRkVCNjMyQTdDOEUyOEQ4MkVCMTM1QUY1RjY5ODRCAA==	2025-12-03 19:58:31.375
wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDN0E5RTc1MDNGQTgwNjlGNDE5MDVFQUI3NURGRDhEAA==	2025-12-03 19:59:26.815
wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDRkIzOTYwREEzMjUxQTY2RDMzMzVDQzU5NEY0MUE0AA==	2025-12-03 19:59:59.648
wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDRkIzNjYzRjAwNkExNDQ2RTk3RkJFNjgyMDkyMDlCAA==	2025-12-03 20:03:33.515
wamid.HBgNNTUyMTk2NzMzNDIwMhUCABIYIEFDQTUzNkIwREMxOEI4MUQxNUQwQjA5OUI1MDdDN0FBAA==	2025-12-03 20:03:42.51
wamid.HBgMNTU3MzkxMDQ0OTYzFQIAEhggQUMyM0YzNzBBQkQwQjRBNkRCNTk2MDkxRDNFMzkzNkQA	2025-12-03 21:23:51.461
wamid.HBgNNTUxMTk0NzU0OTQ1NxUCABIYIEFDODgxODExRTA5RDM2OUJGQUM3QzI3OUJCODczQzZBAA==	2025-12-03 23:22:50.899
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGRjFBRkVCMDU5NDM2QzhCQjhEAA==	2025-12-04 00:08:59.908
wamid.HBgNNTUxMjk4MTY2MjM2NBUCABIYIEFDOTgzQUQyOURGMEI0NzIzRjA0RDA3REIyMTQxNzQ4AA==	2025-12-04 00:32:07.113
wamid.HBgNNTUxMTk0NzU0OTQ1NxUCABIYIEFDRTkwM0E1RTM1QUExRUNGN0VGRTU3NEQwMkYzRjdGAA==	2025-12-04 00:35:37.101
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQ0NGOEU5NUU3QzA2ODNFODM3AA==	2025-12-04 01:10:55.24
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMjJCNkZBQ0RCQTZENEZBMDcxAA==	2025-12-04 01:53:08.479
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTMzODI2NkQ0MzQyQUE1RTFFMjEyMzYyNTc2M0ZBAA==	2025-12-05 01:43:16.137
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTUwQjY2MUQ1QUY1OTlGNDU4QUNFRUIzM0MwQjA2AA==	2025-12-05 01:48:47.682
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUU0OUYyRjIwNzk1QkJERDgzM0RGMTUzOEIxRkY5AA==	2025-12-05 01:49:06.792
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEFCQ0ZGMDc1RjNGNTE5NDEwODhCNDMxMUQxNjNCAA==	2025-12-05 09:38:13.29
wamid.HBgNNTUxMTk0NTM1ODA1MBUCABIYIEFDOTY3Mjk0RDI0MjkwQThDQkU4NzMxQTQ0Q0ZGMkVCAA==	2025-12-05 14:49:53.014
wamid.HBgNNTUyMTk5MDQ4MzE0NBUCABIYIEFDRDMyM0RENkI4MUJERkZGREUxODU3QTJDMTM3ODQxAA==	2025-12-05 16:05:24.694
wamid.HBgNNTUyMTk5MDQ4MzE0NBUCABIYIEFDQTAxODc2MDkyRjY1QjgzRDczOUE5QjFCQ0NCRDMxAA==	2025-12-05 16:05:29.889
wamid.HBgNNTUxMTk0NTM1ODA1MBUCABIYIEFDODRGM0Y4RUJGM0QwN0M1QUVGRTkyRDJGQUE0NUI1AA==	2025-12-05 16:05:56.907
wamid.HBgNNTUxMTk0NTM1ODA1MBUCABIYIEFDQTAyMTQ4MTQyODk5RTc3OURGNkI1NjA1MkJFNEJCAA==	2025-12-05 16:56:19.578
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMTI5QUVDNzkxNERDOUUxQTdBAA==	2025-12-06 02:18:29.821
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNkJGOTYxRTE0RDFGMTlDM0UwAA==	2025-12-06 03:14:52.553
wamid.HBgMNTU2MTkxMDc1NDEyFQIAEhggQUM0RjJDRjUzM0JDRjk2RUQ0RDVFM0EwRkY0NEU1MjAA	2025-12-06 04:05:25.465
wamid.HBgMNTU2MTkxMDc1NDEyFQIAEhggQUMyRDU0RjAxMjMyOTRENkI2QzNGM0IyQzM0NkVFMTQA	2025-12-06 04:36:15.628
wamid.HBgMNTU2MTkxMDc1NDEyFQIAEhggQUNCOTYxNjc1MjU3QTc2MDIxRDEyRUY3MDMyMkUzOEQA	2025-12-06 04:51:42.425
wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUNDNkU1NTg5RTc0RUUxNUIyMDM5QUIzRThBMDk4RTUA	2025-12-06 08:16:22.687
wamid.HBgMNTU5MjkxMTU1OTQ5FQIAEhggQUM1RUQ2QjVCREU5RDQ3RjIxNDM5MkNGMzZFQjAxNkEA	2025-12-06 08:21:28.425
wamid.HBgMNTU5MjkxMTU1OTQ5FQIAEhggQUM3MjE3MTg4MDg2RjY0QkZEMkU2RkRCODFCQzM3RDIA	2025-12-06 08:25:54.436
wamid.HBgMNTU5MjkxMTU1OTQ5FQIAEhggQUNCRTY0M0FEOEIzOUM3RDM5MkJFMDM5ODlFQTkyRDkA	2025-12-06 08:30:01.778
wamid.HBgMNTU5MjkxMTU1OTQ5FQIAEhggQUM3MzEwNjc0NUUwRTA0NDc5OUZBNkY1M0M0NEVDMDQA	2025-12-06 08:34:20.026
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMTgyNEI0RTMxNTQ2N0RGNDA2AA==	2025-12-06 10:01:53.818
wamid.HBgMNTU5MjkxMTU1OTQ5FQIAEhggQUMwMDVERjI2NUZFOTZCMDJGNDA2MTcxNzA0MTk0NTEA	2025-12-06 10:11:55.001
wamid.HBgMNTU5MjkxMTU1OTQ5FQIAEhggQUMyMjlGNEMyQkI5QzREOURDRTYxQTgzQkQ3NjBEQzUA	2025-12-06 10:16:04.817
wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUNCNTlCQjVDNjc1NjE0NEZGMDdDQUEyNjRDMUEzQUYA	2025-12-06 11:09:58.634
wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUNCRkFFMDEyODcyMDBFRDQ5OTNGNDNBQjNGQ0JFODYA	2025-12-06 13:13:51.997
wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUNEQkI1NjU4RDYwMDQ3ODc4ODEyNzMyNzZCMUQxMUEA	2025-12-06 13:16:25.03
wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUM4REI2MzgwNUE5N0RBOEZBNDhDMDRCMENCRUFCQUUA	2025-12-06 13:16:31.023
wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUM3QzRCOEJCMTY0NUE0NzI4RjBDNDRCNkNDN0ZFMjgA	2025-12-06 14:57:49.59
wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUM5Q0EyOEU1QTM4MjY3MjkxMDJBODNBMzVCMDFEQUYA	2025-12-06 15:07:01.032
wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUM4QUU5QTJFMUEzQTE4QkRBN0U5MzQzQzA1MEY1MDkA	2025-12-06 15:07:33.046
wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUNCNDQwMjYxQjk5REJGRjJGRDE2M0Y2Q0ZBOTMxODAA	2025-12-06 15:07:58.886
wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUNERUY1RjI0ODU1RkRERDU2RTM2NzQyNThFRDY3NzQA	2025-12-06 15:08:23.108
wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUNBMDUyNzkwQkMzQzFBODU3OUQ2OUU0NDUxQzE1RjQA	2025-12-06 15:10:30.801
wamid.HBgMNTU4NzgxMzcwODY0FQIAEhggQUNFREY5OUNDOTFBQjY1MEU1QjEzOTI3NzkzMzA0OTEA	2025-12-06 15:11:30.295
wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUNGMzFFNzg5RkI5NEE0MjUxMkZGREIxNzg5MzlDMDAA	2025-12-06 15:16:12.408
wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUNGQTdGQTE1QjYzNEJCQkYzQUVCRDJFMEJBMjhBQTAA	2025-12-06 15:17:15.794
wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUM1M0VENkM1Qjg0NTZENjQ2NENEODcwMEM4NjMzNjQA	2025-12-06 15:25:05.565
wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUMwNzZCRTY4QTBDMUQ2ODEwRTY1RjZDMDhBRTJFOTEA	2025-12-06 16:05:01.436
wamid.HBgMNTU2MTkzNzYxOTU2FQIAEhggQUNDQjcwQkIzNUIzRkRBNERFQjlERDdDODg1NjgzQkUA	2025-12-06 16:29:14.203
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkQ0NTY4MTEwRTNGMEQ1QUUzQjNFMEE2Mjc1REYxAA==	2025-12-06 17:11:48.781
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDRURCQjUwNzdGNzU3RTIyQkI5RjhCRTIyRTAyQUMzAA==	2025-12-06 18:26:26.453
wamid.HBgMNTU4NTk2NjM2MjQyFQIAEhggQUNERkI0MjU5MTQ1MjI5ODA3MkVDMjQyMTgxNUU3NjAA	2025-12-06 18:35:45.247
wamid.HBgNNTUxMTk4MDU4NDEyMRUCABIYIEFDNEE4RENCMjY4NkU2QkQ2MkNGMDQ4RTkyNEEyRjZDAA==	2025-12-06 18:59:04.562
wamid.HBgMNTU1NTkxMjQ1NjIyFQIAEhggQUM4RTlFMEE1M0YwRjI0RkRBNkQxQjMyMUVEMzQwMzAA	2025-12-06 19:51:06.659
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODE2NDgyMjYxNTg2MkVEM0Y5RDkyMDQ0OUVFMUFEAA==	2025-12-06 23:46:32.16
wamid.HBgMNTU2NDgxMTMwNDYxFQIAEhggQUM1NzI1RTA1NEQ4QUNEOUJGREU1MjQxOTg3NTZFRjcA	2025-12-07 00:25:06.849
wamid.HBgMNTU2NDgxMTMwNDYxFQIAEhggQUNFOUI3OEIzQzg1QUU2NkNFODM0M0UwMjAxQkMxRTkA	2025-12-07 00:28:20.785
wamid.HBgMNTU2NDgxMTMwNDYxFQIAEhggQUMyRDdGNkU3M0VBRTI4MDEyNzE2OTVENkU0NjE5NjYA	2025-12-07 00:34:38.098
wamid.HBgMNTU1MTk3MTAzNjU4FQIAEhggQUM4NTcxM0UyQkRBODBEQjFGNTEwMjI1RTVEQjFFMkIA	2025-12-07 00:51:41.324
wamid.HBgMNTU1MTk3MTAzNjU4FQIAEhggQUMzOERDOTcwMUQ5MTE1N0Y0RDUxQjREQTlGNDQ0MjMA	2025-12-07 00:53:46.081
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUEzREExMjEyRkJFQ0ZEQkI2MERGNTgzOUQyNTU1AA==	2025-12-07 05:37:48.951
wamid.HBgNNTUxMTk5NjY3ODg2NRUCABIYIEFDOENDRDBEQ0M4MURCRUI2QkNFQ0Y0MjYzNTZDOUQzAA==	2025-12-07 06:15:27.63
wamid.HBgNNTUxMTk5NjY3ODg2NRUCABIYIEFDNUQxQ0ZGMDI1QUZGQjA1MzJGQUUyMzc3NjIxNDYxAA==	2025-12-07 06:15:50.339
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjEzODhGQkYwMjc1ODRBMEU5ODk0ODMwNEM4MjNFAA==	2025-12-07 09:42:22.649
wamid.HBgMNTU1MTk3MTAzNjU4FQIAEhggQUM3Q0VCM0MwNTFCQTQwNzJGQzEyQkEwMUJBQ0EzODYA	2025-12-07 11:31:12.924
wamid.HBgMNTUzMTk1MzkwNTU0FQIAEhggQUM1REQ3NEVGNzFCOTVDRDA0MUQ5OEI0MkMzODEyNEUA	2025-12-07 13:15:14.506
wamid.HBgMNTU4ODg4OTM2MTY1FQIAEhggQUNBNzhDNDJERTNEMzNGQ0Y1ODc3NUQ1NzRFRDg0NUMA	2025-12-07 13:50:59.228
wamid.HBgMNTU4ODg4OTM2MTY1FQIAEhggQUMxOTgxRURGM0Q5MDBCNzY2MTRENjM3NjAwODM5OTAA	2025-12-07 13:54:31.867
wamid.HBgNNTUxMTk0NDQwMjgwMRUCABIYIEFDM0UxNkUwNjk5ODVGMDRGRDIwOThBQTFGOURBREJBAA==	2025-12-07 14:25:07.937
wamid.HBgNNTUxMTk0NDQwMjgwMRUCABIYIEFDMzc2MkFDQzY3OTM3RTk4ODIzQjYwRUI4NzlGNDMxAA==	2025-12-07 15:07:08.694
wamid.HBgNNTUxMTk0NDQwMjgwMRUCABIYIEFDRjVGNjdCRUREMkUzRjMyRkZFNkNBRjUzN0EzRTVEAA==	2025-12-07 15:15:16.642
wamid.HBgNNTUxMTk0NDQwMjgwMRUCABIYIEFDRUJCMjAxNTZFQUFBNjJCOUVEM0M4NjE4NTVGQTEyAA==	2025-12-07 15:22:50.938
wamid.HBgMNTU4ODg4OTM2MTY1FQIAEhggQUM2RTZGMUNBRDRCQjY1ODJDRjQwMDJFQjVEQzc1RUUA	2025-12-07 17:21:43.528
wamid.HBgMNTU3MTg2NjUwNzYwFQIAEhggQUMwREJGNDA0NkU5RUU3MTQzMkE3OTlGOTI4QkIzNzIA	2025-12-07 18:26:59.428
wamid.HBgMNTU3MTg2NjUwNzYwFQIAEhggQUM2NTRFRkVDREJBRkREQzM4RjZFRkU0NjQyQUI1RTQA	2025-12-07 18:28:54.783
wamid.HBgMNTU3MTg2NjUwNzYwFQIAEhggQUMwMjMzQ0Q4QTYxNEE2QTVDMTgxNDI4MkIyMzMyOTQA	2025-12-07 18:29:26.533
wamid.HBgMNTU3MTg2NjUwNzYwFQIAEhggQUM3NThGNjMyRDkxRjk1NzVBOTE1NUZERUVERjJFM0YA	2025-12-07 18:31:27.716
wamid.HBgMNTU4Nzk4MTA4MjY0FQIAEhggQUM0QzEyMjlBODRDNjY2MzUyOEFDQ0Q0OTkzQkUxQjMA	2025-12-07 18:39:55.231
wamid.HBgMNTU3MTg2NjUwNzYwFQIAEhggQUM2MDczQUQyNTNFQzMyRTU5QkJBNjFCM0FFOTA0NUQA	2025-12-07 18:40:43.251
wamid.HBgMNTU1NTkxMjQ1NjIyFQIAEhggQUM5NkU4NUM1MDdDQzdGQTc2RkNEQ0ZFNjBDQkU0RjQA	2025-12-07 19:06:11.095
wamid.HBgMNTU1NTkxMjQ1NjIyFQIAEhggQUM3MjlBRUMyMzNDRThDQUM4MUI5NUFGNEJDQ0NBNzUA	2025-12-07 19:10:06.153
wamid.HBgNNTUxMTk2Njg1MDEzNBUCABIYIEFDMzk0NzU5RTZDRjc3NURDOUNBOTVBMzRFQkJERUI3AA==	2025-12-08 01:55:52.164
wamid.HBgNNTUxMTk2Njg1MDEzNBUCABIYIEFDQTNCQkFGQTM0QTZDQkVDNkMxNjhBQTJFOTAxQUJEAA==	2025-12-08 02:02:40.161
wamid.HBgNNTUxMTkxNjc0NjU2NRUCABIYFDNBNkU1QjIzRTBFNTkxNDVEMjNDAA==	2025-12-08 03:04:21.157
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODg5MUREMTZCQjkyMUNFOTg4NjgzNDE0MjIzMUU5AA==	2025-12-08 10:10:35.048
wamid.HBgNNTUxMTkxNjc0NjU2NRUCABIYFDNBMzVCREJCRDkwMjBDRkVGMzE0AA==	2025-12-08 13:16:57.728
wamid.HBgMNTUzMTgzOTY1OTE4FQIAEhggQUM5NjkxMjZGM0JBREM2MjQ2QjdEQzBGRDk0RThERDEA	2025-12-08 17:09:28.63
wamid.HBgMNTUzMTgzOTY1OTE4FQIAEhggQUNDMDQ4MERDNUI2RDZFMDgxNEU5OEI0Q0E2Q0YzQTAA	2025-12-08 18:21:41.727
wamid.HBgMNTU2MjkyMzQ0NjQwFQIAEhggQUMyODFGMzg3RDU0OUVBMTM2MjMyREFEMkU5NDFDMjgA	2025-12-08 22:01:08.51
wamid.HBgMNTUzMTk4OTg0NTc5FQIAEhggQUNFQzVDRkUxMzUwM0FGRjRCMEVDNTBFRUZBMEYwNDUA	2025-12-09 00:08:41.097
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzBBMTAwNjcxNzc5NDU0ODVENEM1MzYzODI5QkYzAA==	2025-12-09 14:04:49.223
wamid.HBgMNTU4Mjg3ODMyNjQ5FQIAEhggQUNCNTRFMzU2MEYwODMzNTYxODk3M0FFNENCRDAzREYA	2025-12-09 15:28:29.634
wamid.HBgNNTUxOTk5NDk5MzE4MBUCABIYIEFDOThFNTgwODRCN0E2NTdDNEQ1NzE0ODdERDM0NDYyAA==	2025-12-09 15:53:44.554
wamid.HBgNNTUxOTk5NDk5MzE4MBUCABIYIEFDRUJDMjYxQUFERjhBOUI2M0IxNUE1MUVBQTlDQkM2AA==	2025-12-09 16:09:43.826
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTQwRkI5QTM1QUE4RDIyMDUxMEZBNzkwNDYwRjA0AA==	2025-12-09 16:57:34.734
wamid.HBgNNTUxOTk5NDk5MzE4MBUCABIYIEFDQjk3MjJGNzM2NTM0RTNGMzgyOUIxMkExQTYzRThFAA==	2025-12-09 17:19:13.016
wamid.HBgNNTUxOTk5NDk5MzE4MBUCABIYIEFDNzhEMDhGNDI2RjU0OTQ1RjU1NDE2RkE5OTNBODg2AA==	2025-12-09 17:34:16.597
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjUxRjM3NDc5NTg2MzEyMzhBRTU3REZBNjc0RDRGAA==	2025-12-09 20:47:11.207
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzU5MTcyNTIwNjAxREI0Q0MxOUNCQTMwRjBERTlBAA==	2025-12-09 23:37:18.113
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUE1RTI1MDkxMEI1OThFQTE0QjQwOTQwOTYxNjdCAA==	2025-12-10 11:21:54.433
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTZEQzdEODA4NENGNUYxOUQ1Q0MwQjcxQ0YxNzdDAA==	2025-12-10 18:40:08.143
wamid.HBgMNTU1NDk5OTI1MTc5FQIAEhggQUNFRDA0NjZFQ0I5NjIzNjc5RUQ2MDZFOUVCRkVBMEYA	2025-12-10 20:33:23.48
wamid.HBgMNTU1NDk5OTI1MTc5FQIAEhggQUNFQUVCM0UwNTQ2NkNCRDZERTRENjY0QjlEM0REOUMA	2025-12-10 20:34:24.129
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMThEN0Y5NDhGRkI0NDAxMzVFAA==	2025-12-10 22:44:16.234
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQzgxMDZENUIxMDMwOTEyOUU3AA==	2025-12-10 23:55:14.934
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQTBEOTcyREMwMDNDREE1QUM0AA==	2025-12-11 00:00:49.898
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGRjBCMjUwMDZDNzQyM0I2NjA4AA==	2025-12-11 00:04:52.525
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMjNFMkUxNkY5REY1OEZDRDE0AA==	2025-12-11 00:15:05.771
wamid.HBgMNTU4NDkxNjY1MDAzFQIAEhggQUNCQjk4RDEwNTFEMzBEMTlCNDBGQUQ1ODNFNkNFREUA	2025-12-11 01:37:11.207
wamid.HBgMNTU4MTczMDY5NTE3FQIAEhggQTUwNUZCNDM5RUIzODMzMDc4MjhDNTU1RUIwRjYwMDYA	2025-12-11 05:14:01.47
wamid.HBgMNTU4MTczMDY5NTE3FQIAEhggQTUxMDdGMkREMUU1QzBGRUYyMTZGODI2RTQ3OUE3NDYA	2025-12-11 05:15:48.431
wamid.HBgNNTUxMjk4MTEyOTM3OBUCABIYIEFDQTQxQzZFMjIzM0M1RkNDODg1OEVBNTVBMTY0QTQ0AA==	2025-12-11 08:54:01.53
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUM5MjdENTY1RjlDQ0I5NDU4MkYxNEYxMDg4M0E1AA==	2025-12-11 10:07:19.813
wamid.HBgMNTU5ODgyMjc0NDMyFQIAEhggQUNDMjgxQkU3RDJDRDNFRThFQzM4MTY2RUUzREU5NDUA	2025-12-11 10:14:22.128
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjE0MTJDNzNGRUZCOUUzQkZGQkZGQUUyODM0QjQ0AA==	2025-12-11 12:10:08.634
wamid.HBgMNTU4MTczMDY5NTE3FQIAEhggQTVFMDExMjU0OTQyQTBCNzcyQUNFOUVDRTNGNzQxNzEA	2025-12-11 18:36:23.168
wamid.HBgMNTU4MTczMDY5NTE3FQIAEhggQTUyMkYyNjM3MzVGRDU2Qjc5NTQ4QjU5NjFGNkEzNkEA	2025-12-11 18:37:32.092
wamid.HBgMNTU4MTczMDY5NTE3FQIAEhggQTU0RTZBRjBDNDZBRUNDQTQwNTY3MDhBNkVBQzE1NkEA	2025-12-11 18:38:22.493
wamid.HBgMNTU4MTczMDY5NTE3FQIAEhggQTVBMTBGMUUzRTkzNTdDQzQ5MEQxQzkzNzEzNzdCMDAA	2025-12-11 18:39:20.712
wamid.HBgMNTU4MTczMDY5NTE3FQIAEhggQTU3MUIxOTlGQTI2QTAxQzY4QkE5NzQ2RDlBMTJGNkYA	2025-12-11 18:40:03.252
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUYyQjdDQUIwNTg2MjkzMDQ2Q0U0NEM0OUMyRDU3AA==	2025-12-12 10:09:30.235
wamid.HBgMNTU5MzkxMTE3NjQ2FQIAEhggQUMyNEQ0MzFEOUUwNEUwRjQyNEU3RTEyRkRENDJGRDcA	2025-12-12 10:16:55.124
wamid.HBgMNTU5MzkxMTE3NjQ2FQIAEhggQUMyQzY0RDY5OUYxODgwMTRCRjU5NEMwRjMzQjVFRUYA	2025-12-12 10:19:39.693
wamid.HBgMNTU5MzkxMTE3NjQ2FQIAEhggQUM4NTdBMUU3NDFFQTA0ODQzOEQwMUUzQjhGMEVBRkQA	2025-12-12 10:40:07.213
wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUNEQUYzNTlBMUNFMUQ5QUU2MjFGMTQzMzQ1M0MwMTQA	2025-12-12 11:27:02.259
wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUM1NDc3MEE4Qjk2MkNDRTUyMkRFOEQyNTMxMjc4QzQA	2025-12-12 11:27:59.534
wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUMyN0RBRkQyOUM1Q0Q0NERBN0QyRTM3MDBGOTA4MjgA	2025-12-12 11:28:50.208
wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUM5QzkzNkZBMUI1MTU3OEFCNEIyMzBDMDM5RTc3OTUA	2025-12-12 11:29:17.299
wamid.HBgMNTU5MzkxMTE3NjQ2FQIAEhggQUMyRjJBNUVFMDczNzhEMjM3MThDMDAxRkZEQjE1NTkA	2025-12-12 11:47:45.508
wamid.HBgMNTU5MzkxMTE3NjQ2FQIAEhggQUM1MkYxQTg5NTlERTBGM0ZBRUY5QkRFNDFCNThFNkIA	2025-12-12 11:55:09.151
wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUM3QzZFQTAzRTk1NzIyQ0JFQTM2QTIyMjcxQzI1MkIA	2025-12-12 11:56:34.015
wamid.HBgMNTU5MzkxMTE3NjQ2FQIAEhggQUM4MTU1QTI0NTU1OUI0QzMyN0M3OUE3NTdDMTVFMTIA	2025-12-12 11:57:29.904
wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUM5MkVCMzk1NTA4MjVFREM5QjZCQjU1RTQ4MDIzOTAA	2025-12-12 12:11:51.83
wamid.HBgNNTUxMTk5OTkxMDYyMRUCABIYEkY0NjVBNTFGMDJGRjRBNjU5MgA=	2025-12-12 12:38:26.753
wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUM3MjIwODlFMkUyNzREQTFFODdCODY1RUYxQUE0NkQA	2025-12-12 13:02:05.551
wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUM0QTM1N0VENkZFQ0M0QjVCOEIzMjY5NkI4QzNDRjkA	2025-12-12 13:20:14.306
wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUNCNDAzMEUzNkJFNTdGNDJGRkU0NjU2NEY1M0Q1Q0YA	2025-12-12 13:27:39.047
wamid.HBgMNTUzMjk4MzEyODQwFQIAEhggQUM1Q0M3ODVDRjM4MUMyMjBENzg3NkNDRjUyRDZEMEMA	2025-12-12 13:54:29.684
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTNGRjNGODM2Q0Y5M0RDQUYzRThFODVEN0Q2QUUxAA==	2025-12-12 18:28:32.577
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjE1NEU1M0YyOTlFNkY4NEUzOTlGQjI2RDk2RDMzAA==	2025-12-12 22:22:39.504
wamid.HBgMNTU5MTg2MTY1MjU3FQIAEhggQUMxODQwMzYzNUZBRTZGODJFQTZBNjI5RDQyNDJCRDEA	2025-12-13 00:50:36.271
wamid.HBgMNTU5MTg2MTY1MjU3FQIAEhggQUM4MzczMUQ1MzJFNDA5RTAwN0U0QTg0Q0NCNzAxQjMA	2025-12-13 00:51:24.521
wamid.HBgMNTU5MTg2MTY1MjU3FQIAEhggQUM2QTA4RkExMjQyMTA1OEU3MTk1NUQ0Mjk3QTZGOEUA	2025-12-13 01:19:03.876
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTUwMjcwRDI2OUNBMTZDNzcxNTkwOTU2RkFEOEU4AA==	2025-12-13 16:25:13.664
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODYwMjFGOUFEQjE5QzFCRDczOUUyRjc4QjgzQzc5AA==	2025-12-13 18:58:17.487
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTY0RTM0OTBDOEQwRTVDMkFDNzUyQkRGNDQzQkJEAA==	2025-12-14 14:17:25.986
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDJDRjkwQUQ1QjUxQTM3NTdEMEE0RUIzRDhGRkQ3AA==	2025-12-14 14:17:41.494
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGODNGMTU5ODA4OEZFRkI2OTQ1AA==	2025-12-15 02:13:13.971
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNzkxMzMwRUNERkNCOTJFMEU4AA==	2025-12-15 02:52:26.957
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMzk3MzJCOUEwNDk3NDMzNzkwAA==	2025-12-15 02:53:33.789
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGRUU4RDcxRDQ2Q0EzQUFEMEYzAA==	2025-12-15 02:54:48.446
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNjRDMDU1OUVGNUIxQThDNTY3AA==	2025-12-15 02:55:56.315
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTBBQTgwNDlEMzVCNzc4QTg5Q0NCRTAwRUQ4RjUxAA==	2025-12-16 03:49:18.575
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0Y1QzU0NEM5RjRDNUU3QTY1MjlBOUVENTk5RkMwAA==	2025-12-16 03:58:04.725
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEM0MEVCRjg4MDAwOTA4NkQzQkFFMTJFQzg1NUVBAA==	2025-12-16 04:15:01.346
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDZDMEVERkVBM0FERUZFNERGRDMzMzlGMUQ0OUY3AA==	2025-12-16 16:02:22.139
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTJGMjM5MzZDNEFBRTk0RUMzNEQyQjg4NTI5ODIxAA==	2025-12-16 16:44:02.277
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNEM4QzhGMTg2NjBGMkQ0NDZEAA==	2025-12-17 01:11:53.049
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMzE1Mzg5NDVFN0NGNzIzNkUwAA==	2025-12-17 02:03:32.798
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjQ4QUM4REVGNzE1QzcxQzI4NTgxNkZFQTBEOUYzAA==	2025-12-17 02:26:10.611
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzQ0NzE5ODJGQTdBNEQ0QzdGMkFFQTgwMjVEQTJFAA==	2025-12-17 02:46:05.574
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNEM5RTRGRkQ5MEYzM0U0NDM4NDlGMTNENEY4RDYzAA==	2025-12-17 03:20:09.142
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUYzMjc3ODUxMjBBNjc1NUQ3MDY4NDc5OTY5Njk4AA==	2025-12-17 03:55:52.839
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjk3QTczREI0MjI2RTU0OTgxN0E1NjVCMTA4MzQxAA==	2025-12-17 04:15:40.869
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDRCREFCNzAyNEE3ODRBMUNCQTM0REIyRkQ5QUYxAA==	2025-12-17 23:56:18.296
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGODdDRjY1OEJGRkExRTE4NjQwAA==	2025-12-18 00:08:23.997
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQ0Q4MEJDRTUxNUIxNEYxRDcyAA==	2025-12-18 00:20:15.803
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGM0YzODczREZCOThDOTA1MTYyAA==	2025-12-18 00:20:40.312
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMjk4MzFBNzRBQ0JGQ0Q1OTlFAA==	2025-12-18 00:35:38.889
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNEUyNzkxNkEzNkNCQTM2NTY3AA==	2025-12-18 00:38:34.62
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGRDkyMDVCMUI0RDZEQzcwRDFGAA==	2025-12-18 01:25:55.828
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQzE3MEY4MzBFNDg2NEE4NThCAA==	2025-12-18 01:26:39.12
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMTBGRkIwNkVFOEZEN0FGOEM2AA==	2025-12-18 01:31:59.464
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQkVGMDU0RkQ0MDREOEVFQUYxAA==	2025-12-18 01:32:17.443
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGRDVDMTRGOUYyQjZDQjQwMjQzAA==	2025-12-18 01:32:40.227
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQUY0NTE1M0MyQjYzMTJCNzREAA==	2025-12-18 01:35:06.548
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQjFFQ0QzMEM4ODk1MzI4NDhFAA==	2025-12-18 01:36:09.33
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGRTc0QjM4QTQyMTU0QUVEQ0Y0AA==	2025-12-18 01:41:29.249
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQjAxRkRFODFFRjdGMTY4MTRDAA==	2025-12-18 01:41:53.026
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMzc1NEQwNzZFOUFCNTAyNTFFAA==	2025-12-18 02:37:41.44
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGODI1MDYyRjBBM0NFM0VGRTREAA==	2025-12-18 02:37:54.879
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQzk4QkEyMEM2QjU4QUY0MDFCAA==	2025-12-18 02:38:10.42
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNTIwMjJCMjczNUU1ODQ0Q0E1AA==	2025-12-18 02:39:09.884
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNzE2NkY4NDVGMDU3OTEwMUU5AA==	2025-12-18 02:39:56.26
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQjRDQ0EzMzdBMzI0QUI1M0FCAA==	2025-12-18 02:47:25.854
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGOEQzQTYzRjQwRkNCNUE0RDdBAA==	2025-12-18 03:04:40.535
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQzQxMDczN0I5Q0ZDNkI0NEQ5AA==	2025-12-18 03:05:10.281
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMUFDRUNFOThDRTU4REU4NkRGAA==	2025-12-18 03:09:56.624
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQzhFNDFEMzY0QTdEODNBOEJCAA==	2025-12-18 03:13:08.131
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGRDkwQjk1RTQzQ0FFODlCMjM2AA==	2025-12-18 03:24:56.95
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMDI3NEJGNUU4MTREOUExQjkxAA==	2025-12-18 03:25:17.858
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGODgwMTM5MkE5NjlCRkI4Qzc1AA==	2025-12-18 03:28:32.595
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNEVGMzM0RjFFNUI0QzI1M0UyAA==	2025-12-18 03:30:36.831
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNzY1NTVERDNGMDQ4OTlENTBBAA==	2025-12-18 03:39:31.654
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDMjlGMjYwQzhBMUQ2NTI2OEFEOTU4MUIwNTJCNEE3AA==	2025-12-18 16:28:30.976
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDMTRBQzBDNjEwMThDRjcxNEMwOTFBRDg2RkZDQzUyAA==	2025-12-18 17:17:03.222
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDNUZDODMwRUY5QzNDNTU4MkNGNDgzNEE2QzlEMUUzAA==	2025-12-18 17:17:03.269
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDNjg3MjFDMjdDRTZGMzY4Rjk1RENFQ0M0RkI2OTIxAA==	2025-12-18 17:17:03.799
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMjQ0QTlENjhFMUM3OTRFM0U0AA==	2025-12-19 16:53:56.321
wamid.HBgNNTUxMTk2Njg1MDEzNBUCABIYIEFDRDYyN0VDRTM1OEI0MzdCRjk5RjRBOUVEMjA5NDlFAA==	2025-12-21 09:21:16.095
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODFDRUY0Nzg4REQxMDg5MUVGQTFBQ0VFRTdFNDZCAA==	2025-12-21 17:51:40.095
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDZGMUEyODEwQzMxOTQ1MTJGMDE1MEUxNTA3RUEwAA==	2025-12-23 16:01:42.622
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjQ5NTU0N0M3RUQ3NTQ2NkM5NTA5NDIzNDk2NkM0AA==	2025-12-26 01:19:31.176
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEIxREU2MkI1NjcwQkZGRjAxRDVDOUVBMkJFRjcwAA==	2025-12-26 01:58:26.132
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDU0OERCRkVGQzEwNUZBRUYyQjIxRkQ1MDY4RTlDAA==	2025-12-26 12:43:37.661
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDN0EzNDZEODBBNEMxMDA1NEQ3OUMyOEUyNjBDN0MyAA==	2025-12-26 19:54:01.901
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUNBN0RBMDBFNDgzQkI4RDVFNDQ0M0I4Q0VEQkYwAA==	2025-12-26 20:34:31.588
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjIyOUZDMUIwNTRCMTE4QUQ2NkZBNjZGQTFDQTYwAA==	2025-12-26 20:59:46.258
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzVGRUYxNDk1RkFGMDgxNEI2ODE5QzI4OTBFRkQyAA==	2025-12-26 22:09:00.308
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGOUYyODU2NjU1OEQyQjUwM0ZGAA==	2025-12-27 01:27:48.156
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQkU5MDY0N0ZCQkQ0QzdDMDQ4AA==	2025-12-28 01:36:12.849
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQzREMUI1OTAyRkQ4RTA1RDNEAA==	2025-12-28 01:40:50.654
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjVCN0ZFMkQzMkI1QzcwRDU0OUNCMTk2NEQxQkE5AA==	2025-12-28 05:36:01.787
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNjhENUI0NjgyMjRBNkNCN0I1AA==	2025-12-28 14:37:21.025
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQTRCRjI4ODQzRUJFN0ZCNzU0AA==	2025-12-28 14:37:27.737
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNjM5M0E2QThCNkNDNzk1NTEzAA==	2025-12-28 14:40:51.954
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGRkYzMTNGQjY1NUQ1OTk3MTk4AA==	2025-12-28 14:41:17.394
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjQ5MjY5N0YxNEIzNDVCRjFDNjU3RkM2MkVDNTczAA==	2025-12-29 00:09:02.059
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzc2MUVGNzE0QzA4NTNGNjQ4RTdGMEJFMDJFREQ5AA==	2025-12-29 01:01:15.357
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDJCNEZERTFGMTNBRDZGMTRFNjA1RTY4QTY0OTVDAA==	2025-12-29 01:02:01.041
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQTVGMUQ4RDI2RjcyNUQxRDIyAA==	2025-12-29 01:19:51.124
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMEQzMTc4ODNCMjhBQjY0RTgyAA==	2025-12-29 01:21:57.815
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQTZERjVBQTdDM0QwQTQ5OEZCAA==	2025-12-29 01:34:54.719
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMDRGMEVGMzg4MTI0RTAyMkQzAA==	2025-12-29 01:35:27.658
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMjI2MjhFMkNGNTIyQzVFMDVBAA==	2025-12-29 01:37:50.641
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMUJFQTI3MkFFMDlDNDU4QUIzAA==	2025-12-29 02:45:26.677
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNjgxRjIxRjU3NkYxNDgzNzlGAA==	2025-12-29 02:45:53.757
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQzQ0MTBCOUYzMkE1QzQ3Mjc3AA==	2025-12-29 03:00:10.81
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGRjYxQkI4OEEzRTU4MDdCNjQ5AA==	2025-12-29 03:00:38.056
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNDE4ODVBQzQzNDg0OEZCQkQ4AA==	2025-12-29 03:12:43.479
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGRURGQzRGRUE5MzRCM0JGRkUwAA==	2025-12-29 03:15:23.031
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMjNENkM0MEQxMkFBNkVBODUxAA==	2025-12-29 03:16:22.262
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQTg0RjE0NjFCRkE0NTBENzREAA==	2025-12-29 03:17:23.213
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGN0RBRDQ1RTE3RjA5N0QzMUEwAA==	2025-12-29 03:17:37.26
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQTczMTlFMUMxNzdDRjJGNjhGAA==	2025-12-29 03:40:24.001
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMDA2RjZEMkFFRDU5Q0MzRTU0AA==	2025-12-29 04:21:46.816
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQUY3RDM3RjQ1QzQ3QjM0QzlGAA==	2025-12-29 04:24:33.035
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQjE2OTE0OUIzNjEyOTAzN0Y3AA==	2025-12-29 04:24:57.891
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDNEU1MEM2ODcwMTEzMTY5MjlDNTRDQzEyMjYwRDA1AA==	2025-12-29 10:45:39.031
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUNCOEU1RDg2NTA2NzQ0RUNBRjhFQjFFOUQ1MkYyAA==	2025-12-29 23:51:21.161
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMDFCRTkxRjZDRDcwOEUyMTQ3AA==	2025-12-30 01:06:20.069
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNTlDOUZCMTk0NkM2MjAxQjM2AA==	2025-12-30 01:07:32.613
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNjcxOEQxMjE5MjU5MzNFRTI2AA==	2025-12-30 01:08:20.686
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGOTFFRkFGOUEyNTNBNzY4Mjk1AA==	2025-12-30 02:13:24.928
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNTE3RERGOTQ5Qzc2RTVBRTBEAA==	2025-12-30 03:43:12.992
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMUJDMjAzOUQ1OEYxQjIyNjI3AA==	2025-12-30 03:50:45.837
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQUIzQTY5MzA5NTVBNkY5OUU2AA==	2025-12-30 03:51:29.416
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGNjY3NkNBOTBCOThDNEZFNjIwAA==	2025-12-30 03:51:59.771
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGOEZFQjgyQzg5QkUzRTE4NzA2AA==	2025-12-30 03:52:49.149
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGQkNGOTJFNTMxMDIwNTdGQkNEAA==	2025-12-30 03:53:29.486
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGMDc2RTkwNEExQTE5MTU4REY1AA==	2025-12-30 05:04:54.677
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFDNGM0YwNzFDNDVGOUM2OTYyMTRFAA==	2025-12-30 05:26:38.788
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDY4QjkyMDRDOURGODk3QjQ2RTBBMjhFMTkyQzFFAA==	2025-12-30 05:38:41.268
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUQzOTA3NkNFRDIyMzUzQjdCNjRBMjg2RjQ2NERDAA==	2025-12-30 05:53:32.243
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDZFMTNBRTQ0MzQ0QkI5ODgzQTlGNkVGRkM2RTQ3AA==	2025-12-30 11:08:12.131
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTgxODk0NEE0RTc0MEY3NUVFNDM1NjQ3RkFCMERCAA==	2026-01-01 00:28:03.228
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUE4OENBQThBRDUxMDU4MDZCNTY5MkQ2MjBDRjhEAA==	2026-01-01 00:50:14.657
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjc1M0MwMkJFODgwMkE0NDYwNzZGNzE3RUNDRDUwAA==	2026-01-01 01:29:19.467
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkQ1MzNDODFGMzU2OTU4NDdBRDdEQzIyMzE0NDAzAA==	2026-01-01 01:29:19.895
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOUQ5NDcwQURGMUU5NDhDMDJDQzUxRDczODYwMDI2AA==	2026-01-01 01:32:26.334
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUJGMzY4QTFGNDI4NUQ5RTY0NkIzNTk5RjAzQkUzAA==	2026-01-01 02:35:01.562
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjk3RTdBNDFDNDBBNzc1RTczNjIzM0ZBQTkxQTY1AA==	2026-01-01 02:36:05.937
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDN0U2NDFENDUzQkQxNkZGMUVCN0U3MjI1MUU0NEM5AA==	2026-01-01 02:45:47.434
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTYzQTc3Q0JCNEUwQjc1NEQwMkMyNTdGMzU2NzI3AA==	2026-01-01 02:46:09.19
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzMzQUEzOEEwNDdEMTQ5NkY3MDkzM0U4NUMxODlCAA==	2026-01-01 02:46:38.206
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTI1NzA0Q0Y2NkJGMzREQzIyOEI1Q0IxQTg2OUI0AA==	2026-01-01 02:47:02.09
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjg1OTIxREYzOUYzQ0JEQjRBQjRCM0Q1MTZDMUU1AA==	2026-01-01 02:47:32.147
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTkzNENEMzA4RUU1QzdCODAxQ0JBOTEzNTY3MzI2AA==	2026-01-01 02:47:49.002
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTYyNTIyQjA2NTRGMjBBOTU4QUVGQzhBN0YxN0YyAA==	2026-01-01 02:48:09.547
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUI3ODBBN0M4REEwQkVFQjdGRENFMDhDRDY1MjY2AA==	2026-01-01 02:48:22.504
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzRDNjM4OUE1QzFCOEU4RkY4RDYzNjM0RDUxRUFGAA==	2026-01-01 02:48:38.144
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMkMxMzM0OURCNEEyMDNBQzM5ODJCODVBNUJFMUE4AA==	2026-01-01 02:49:01.559
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTlGRUNBOEYwRTNGOUYzRDEyNDhCQTJGOEZEMjQ3AA==	2026-01-01 02:59:34.896
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzkwNDQ0NTE0RDg3MzcxMEIzOTI0Rjg4N0YwRERDAA==	2026-01-01 02:59:48.608
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOUMwQUMzRENENjQyRURFRDM5NjIyMzA1MjMyMzdFAA==	2026-01-01 03:00:08.023
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMURDMTVBOTdENjBGOTRCNDg2RTRCNjM0QzdGOUI3AA==	2026-01-01 03:25:55.286
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTk0RDI2OUVCNDhCMEM4QjcwNEE3RjNFQzAwNkU4AA==	2026-01-01 03:26:15.377
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjIwRkYwQ0ExMkMwMzVEODY2N0ZBN0EzMjdGQkFFAA==	2026-01-01 03:26:25.964
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjNFRjY3MjBFOTA5NzhCOEY2MDZCQ0YxOTQxQjgxAA==	2026-01-01 03:26:48.639
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODY3RDJEQ0NCOTlDRUMzQTI4OTM0M0FGMThBQkI0AA==	2026-01-01 03:27:10.575
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjg3RDA3RTM0NjY4MURCMDNCQUI5MTUxOEJGQjM2AA==	2026-01-01 03:27:21.903
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUEzQzk5RTFBQUM3NDY0Q0VBMjNCQ0MyQzU5Mjg3AA==	2026-01-01 03:27:27.845
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDc2Nzk5NTk2ODk4NkYxNEYyQ0UwQTM4REIyMzRBAA==	2026-01-01 03:36:49.975
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEEwMzc1NDQwRjQ4RTU3MEE0RjE1OUM3MURCMUUyAA==	2026-01-01 04:19:25.592
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOURBQTcyMkQzNUMzNTE1RTQ1ODE2QTlCMkVBNkE4AA==	2026-01-01 04:40:20.132
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjVBM0ZERjBGREU1MDY1ODIyMEU3NTU4NEZDNkRBAA==	2026-01-01 04:40:30.254
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUI0MjY3RDNGMDlEQkU2OUY3N0Y3ODdBMDk1RERCAA==	2026-01-01 04:40:43.718
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUVFNEMxMjk1RUNGMTMwRUZBQ0MzODI1OUZFOTQ0AA==	2026-01-01 11:18:45.429
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOUNGRjVDRTFGODZFODQ4RkM0MjRFNDRFQTE1RTA2AA==	2026-01-02 00:07:06.269
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjQzMTNFOTA4QjZFOTVGRDkxQjlEQzQ4NDgzMzQ3AA==	2026-01-05 02:51:34.543
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMkY2MTI4OUNBMjI0RUJBQzZCOEEyRTM0MTYzNTE4AA==	2026-01-06 00:55:26.672
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0IzNjA4M0ZGQzQ5NjAwMDA0MDA2RUNEQzUxQkE5AA==	2026-01-10 01:08:53.145
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDQ0RkNCMUJCRTZFMTY5NTM1QTY3NTNGQjYzMjYzAA==	2026-01-10 01:09:25.043
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA4OEJCMTY1QUNEQjhFNzhDREYA	2026-01-10 01:18:51.04
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA2NzFBNjY3NTVBRTRFOUU2MTYA	2026-01-10 01:20:27.376
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBDMzlBN0I4NThEM0FEM0YyNzgA	2026-01-10 01:22:27.905
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA4NTkxNkZDQUNGRDQ1MzkwQzUA	2026-01-10 01:23:32.678
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBFNjIwQ0JERkExRUUwM0ZDMjcA	2026-01-10 01:24:09.646
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBBODNEOEExNzExREIzREI3NEYA	2026-01-10 01:24:48.427
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA5RThBOTI3NjY3RjhFNDlDODQA	2026-01-10 01:25:28.183
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBFMzIwNzE5M0E5OURDNEIxQ0MA	2026-01-10 01:25:57.492
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBDQjQ4MEM2NTE3RTI5NEFFMDYA	2026-01-10 01:27:13.233
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA3MDA4N0Q3OUREN0Y5RkI2MkQA	2026-01-10 12:51:51.801
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA2NTI5RTI1QkE3OTc0MUMzRUMA	2026-01-10 12:55:50.061
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBFQjgzRUUyREU1RUUzMzc1NkQA	2026-01-11 01:40:11.767
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBFMDk5REM2QTgwODM1MEUwNTIA	2026-01-11 02:26:21.848
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBGMTkyNENBNjlBMDZGMUMzQzQA	2026-01-11 03:50:37.137
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA1MzkxMEZDNUM0QzRDNEI3MkQA	2026-01-11 04:40:54.735
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA1NjYyNDJCNTczNTczQjlDNjgA	2026-01-11 04:57:09.449
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBGQUZCQUQyNjNFMjc3RTQ1NDMA	2026-01-11 05:20:52.346
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA2RjVFMjg1NDZGMUNDODdDOEUA	2026-01-11 13:45:50.375
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBBRTM4MkY4QUYxNTQ1ODU2N0IA	2026-01-11 13:46:02.953
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDY3OUFDMzZFRUVBMEExM0I0RjlBMjYwOTUyQkEwAA==	2026-01-12 17:43:19.472
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODM5QzcyRDAzQkNFODc0NzQ2MkY5RDExNjZFNzU1AA==	2026-01-13 00:35:59.989
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0ZGMzU0NDcwRjExQTM3RjY4QTg0QjhGQzQyOEY0AA==	2026-01-13 00:38:09.257
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkEzMkE5NTcwMjgyNTAyQjk2NjJGOEIxQzExQjIzAA==	2026-01-14 00:29:22.324
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODg0N0E2QUY4NDdDRjU4RTc1ODBCMjU3MkVGQ0FBAA==	2026-01-14 01:14:40.795
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0VBMkJFNzNCMTM3ODAyNkE0Q0E4Njk0RjU5M0Y5AA==	2026-01-15 02:11:50.791
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTk0MTAxRUMwMkExNzNFMzRCN0Y3MTY2RjcwRTA5AA==	2026-01-18 23:23:26.922
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODQ5MTA5RjE1MERDQTVGQzBGQjc3MDk3ODc2QjNGAA==	2026-01-18 23:23:27.416
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEFCMEU5MzMyODM4RDI1ODRENjU0QzE1Q0MxNDc2AA==	2026-01-18 23:41:13.776
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjRGNzQyRjQxMUFGOTNEMDBCMzI0QzgyNzJBNDNDAA==	2026-01-23 14:06:54.16
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjdGREFDOEFGNjcwQUM2NzUzNEVENUJFNjkyOEFEAA==	2026-01-23 14:08:16.077
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkI3NjAyRUE0MzJCMTYwMjlDQThCMDM3NDE4NkU3AA==	2026-01-23 18:09:32.775
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEYwQTYwQjgzNzdFQ0Q3RkI1NTJCRDk3OEVGMEM0AA==	2026-01-24 00:52:21.667
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDg1MTI3OEM2RUVDMTcxODc2OTZGRDg3Mjk0NDc5AA==	2026-01-24 01:09:16.57
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNEI1RThFMjRGNUU3QjdDNzg3RTREQkIwMzhCQzk0AA==	2026-01-24 01:28:09.62
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0U3MURCMzIzQjg1NEY3MDY4NERFNEQyMjZBRDVEAA==	2026-01-24 01:28:10.024
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzBDRkRGM0I2REIwRkI3RkNBRDI4Q0FFNjkwMDI3AA==	2026-01-24 01:28:38.793
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0M1RENFRTQ5NkM0NzREOTI0QTI2MDg5NzY4MkY3AA==	2026-01-24 01:41:21.69
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0JFMzAxQUQ1RjVDOEQ4QzBERDUyMTQ3RTQ4OTlCAA==	2026-01-24 01:50:46.192
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkQzNzMwMDA4RjZEQzk2MzFFMzdGODcwRjk3QTYyAA==	2026-01-24 01:54:14.583
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDE5RDQyRTI3NThGQTQzRkI2NkY5NDk4MkJDNTA2AA==	2026-01-24 02:15:11.688
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUQ2OUZDNTEyODc5MTkwNjczNjJFMDZGOTM1QjA5AA==	2026-01-24 02:15:40.944
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDREMwQ0EzOTMyQURDN0FGRDc4Mzc4RDlCRTQ3N0YwAA==	2026-01-24 02:16:01.33
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOENFRjREQkEyOTI3RDdGM0U2MjUzQUQwNUNEN0MxAA==	2026-01-24 02:54:44.548
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDE3ODNDNUUwQjM0QTdGQTE5NEZBMzYzQzgxRTNFAA==	2026-01-24 02:56:34.375
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDRFOEMzNzZEOEREMDRGNzQ0QkVEQUQxODBCODVCAA==	2026-01-24 02:57:13.514
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjk2NEQ3NkQ2QzNBRjVFNEE4QjVEMTA5OTg2MDlGAA==	2026-01-24 02:57:55.38
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDU5NDc1NkRGRjYyNjJFNDk2NjZGNDIzODM0NUM5AA==	2026-01-24 02:59:29.141
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUM2ODVBRkNBRDFBNzIxNzk0NTZFMUU3OTBCQzU3AA==	2026-01-24 03:40:26.033
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjUzQTdEOTE3MzgzNTg1NzIwMDI5MUZGMUQ0MTE5AA==	2026-01-24 04:07:28.806
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODc2MkU4NjBEN0I1QUJGNEM5NDQyNzZGN0JBNUNCAA==	2026-01-24 04:07:47.418
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODFFQ0Y4NjlEMjBGMDU5OThEREM0NUY1QzQ0MTYyAA==	2026-01-24 04:08:22.715
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEY0NjlDMjk2QjA1MTMxRDIxMUU2MEFENDYzNTgxAA==	2026-01-24 04:10:50.964
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDU5RDI2MzJFREVFMEU3MEIzMkUyN0VFQjY3QkIzAA==	2026-01-24 04:11:00.682
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTA4Mjg4NzFGODJGRjZFRDgyRUM1MkU2Qzc3NUVDAA==	2026-01-24 04:29:24.87
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEI1OUI0ODcxNDA4OUZGQjczRDY3QTAwRjMzNUJCAA==	2026-01-24 04:30:17.341
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0YwRTg3NUIwRUU0RDM5MTBFNUQ2OUQ3Q0FBMDlEAA==	2026-01-24 04:30:54.76
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTQxQUM5REE4RjJDMUZDMUVFQkNENDU3NzE5Qzc5AA==	2026-01-24 04:31:18.79
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkQ4MzlFM0RBMjY4RkY5NkFEQzVBNDkxNzM0QzgwAA==	2026-01-25 01:02:18.988
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjk4NTNFRUY0MTI2OUY0NUVEOTAyRkQ1QTEzN0QwAA==	2026-01-28 02:27:54.333
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUQ1Nzk3ODg3Qzg2QkQzRjQwN0YwNzNDRjJEMDBEAA==	2026-01-28 03:34:20.207
wamid.HBgNNTUxMTk5OTkxMDYyMRUCABIYEjg3MEYxMUJBOUQ5QjcwNUQyRgA=	2026-01-29 15:50:59.475
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTRCREQxRjk1ODM0RTA0RTU1MDM2Q0VBQTg3RkNFAA==	2026-01-31 01:17:21.615
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjAzQkUwRkVCMTYzQkNGODdDOUZDRTlDNzYzRDEwAA==	2026-01-31 01:39:20.401
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUI2Q0YwOTQyN0Y2QjZDQUNEMjVDNTMzNDUwNzQ2AA==	2026-01-31 02:44:51.665
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUZGQTU2Q0RGMTA0MEFCNzI5NUQyRkUyNjU5NzU1AA==	2026-01-31 02:56:13.335
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTcwNDMzQUIxMjdDQkRFODZDRDI4N0NGNEY0RDQ4AA==	2026-01-31 02:57:29.882
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODkxRDk4RTVGNDRGN0IyRDY4NzE5NUNCNzMxMEQ0AA==	2026-01-31 02:59:09.74
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkM0M0E2RkQ0RkQ0OEVGQ0ZDMTE2M0ZGQzAwQTY1AA==	2026-01-31 03:04:46.645
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDZFMTFGNEFGRkJEQTNDNTM1NTQ2NDk0MkNGOUEwAA==	2026-01-31 03:23:10.248
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEE2RTgwQTMzQzUxMzQ5OTIxNzg5OUEwNTY0QkU4AA==	2026-01-31 03:55:41.314
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjE3MjNBN0YwMDE2NDU1MjA4RjVFNzQ0RTgyRDZCAA==	2026-01-31 03:55:41.715
wamid.HBgNNTUxMTk5OTkxMDYyMRUCABIYEjMxQjZFMzc0NzIyNjcyNzJFQgA=	2026-02-02 12:40:06.44
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOUYwRkY3NzM5RUM1QjM2QzQzMzNGQjRBNDc5QzI1AA==	2026-02-05 04:40:24.336
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBCMzEyNzFFNDhCRUFDMjhEMzMA	2026-02-06 03:25:18.609
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEJBOUJENzdGQjExMEU3QzMwRTQ0NzRBODcxNDI5AA==	2026-02-06 03:47:24.106
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTkxQkQ1RUMyOUM2N0RCQjkzMzYzQ0FDNzgxRTVBAA==	2026-02-07 02:50:29.663
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDM2QUQ4MjUwOUUxQTNCQUZBOEE2Nzg0OTQzMkRCAA==	2026-02-07 23:49:59.905
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDMDNBOThFODQzMTdCNzFGQzgzOTJFRThFQkZDQkNBAA==	2026-02-07 23:51:46.229
wamid.HBgNNTUxNzk5NjU2NjA1NhUCABIYIEE1NzlDQTEzQzI2QjYyQzBCMEY5NzlGMjQ4OUM2RTYxAA==	2026-02-07 23:53:01.133
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDQkMxRDlBNUZDOTcyRTIzNzY0QUM0OTBDQTJBRjU3AA==	2026-02-07 23:54:08.746
wamid.HBgNNTUxNzk5NjU2NjA1NhUCABIYIEE1NjNCRTRBNjJERjFBQkEzRjE0MDAyQUU3MkU3MDE0AA==	2026-02-07 23:54:21.2
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjRFNTg5QjMyM0EwRUZCMTFBM0M4Q0Y0NDhEM0RCAA==	2026-02-07 23:55:22.276
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzI4ODA5M0UyMDEwRUU1NzFGOUU3Njg1QTRCOTYyAA==	2026-02-08 00:00:07.732
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUU3OEM4MjYzMTkzNTU5MDJBQzcxOUFDQTJFMEE5AA==	2026-02-14 22:02:27.319
wamid.HBgNNTUxMTk5OTkxMDYyMRUCABIYEjE2RjNFRTU0MEY3RDhCREZCRgA=	2026-02-20 15:38:20.846
wamid.HBgNNTUxMTk5OTkxMDYyMRUCABIYEjI5OTUxOTIyNzBFMjY0Nzg1QQA=	2026-02-20 15:39:11.533
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTY2OUJFNjI2Q0YwOTUzRjg4N0JDQ0M4QzY1NTg2AA==	2026-02-21 19:23:19.513
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTQ3Nzk2MTY1NjQzRTc5MDkxMjY1MzQ2NTk1MTlCAA==	2026-02-21 19:28:35.943
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDg5Q0MxMTQ2QzRCQTVEOURDREYzRTA0QkNEQjMwAA==	2026-02-21 19:41:16.611
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkY1MDc4MUE2OTBFMTA2ODIzMzRGMEZCNDEzNkU5AA==	2026-02-22 04:05:16.997
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzczRTUzNEQ5MDM5RUNBNkE2Rjg1N0Q1ODZDODkyAA==	2026-02-22 04:33:19.887
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTVEQTYwRTg5OEQ4OENFREY1QjYxQzZENDRGODhDAA==	2026-02-22 04:34:55.208
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOUFFOTc2Q0QwN0U3OUNFNzA1Rjc1MzZGQTM2NzBCAA==	2026-02-22 04:36:55.279
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOUFGODBFMzUzNDU0MTUxNEUzMEU5NzE1MjA3NzIyAA==	2026-02-22 04:39:29.661
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDI4MDEwNDdEOUEzQTI4ODA1QTFBRDQ2OURBNTVCAA==	2026-02-22 04:39:31.672
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUUyQ0FEM0ZENkY2MjFDNTQ5ODgzNzMwRUQ2ODBCAA==	2026-02-22 04:39:42.281
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDE3N0U2QUQzQTBDQTMxNjVFQzE3OTREMENBMDlDAA==	2026-02-22 04:49:42.447
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEUxNTRBODNEQTBBNjNEQjJBNkIyRUI2MzBCNUVGAA==	2026-02-22 14:56:05.955
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNEM5REM2QjQzNUFFQ0NDQjMxMUExRkYwMzY1RTUxAA==	2026-02-23 02:34:31.333
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODM4QzYxMDNENzVGMTg5NkM1RUFGODFCODQwQkQ0AA==	2026-02-23 02:38:12.641
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDlCRjRBQTlDRUY4MkJGMDUwQTREM0VDREJDNEQ3AA==	2026-02-23 02:41:12.747
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUI0MTM2QTA4N0ZCRjU4RTIxRjk2MzJGNTEzQkU0AA==	2026-02-23 02:41:13.031
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNEUwNEMzNDJFMEI1QzVDRDZERTU2REI0NUQwQzZFAA==	2026-02-23 03:04:03.517
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDQ1OEY1RTNFNkU4QUQ1MTQyOEM1OEM3QUY2MDMyAA==	2026-02-23 03:07:35.631
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTVENDg0QzQxQTMwQjZENjQ2RTFBQkE5NDVBRUVGAA==	2026-02-23 03:07:41.916
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzdGM0I5NkU5NjcxRjIxOUQwMzhGMjMxRkE2MTU5AA==	2026-02-23 03:11:46.275
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjZGMUQxQzhBOTM4NEQyNTVFQjc2Q0Q1REI0MTMxAA==	2026-02-23 03:12:46.637
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTJGMTIxQjJFQUQ0NzQxRTdGRUEwQkRCODQwRUE0AA==	2026-02-23 03:24:55.821
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjJENDlCREVDMDg4NkIyMzRFMzU0M0U1QjRDNTQ5AA==	2026-02-23 04:58:21.406
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDk0REIzN0U1OTdDMURERTFGMkJBM0ZCMDE1NEQyAA==	2026-02-23 12:06:18.193
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkEzMzE5MTBGMzAyRDNGMjM0QTA5QUU4OEE3MzdFAA==	2026-02-23 12:08:14.371
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0QxNDEyQjdCRTUxNTQ1RTZDNDY5QzAyQ0EyM0IyAA==	2026-02-23 12:08:24.874
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODM0OEIyODlFQzk0RENBMTU3MDMxRDlFRTdCRTc0AA==	2026-02-23 12:09:24.609
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDRBQUYwMzFBQTE1RjMwMUY4REMxMzg5RkM1MTZGAA==	2026-02-23 12:11:05.397
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjg4N0E3MzQ1MDhDNUEwRUY4RDA2N0Y0Njc5MzY1AA==	2026-02-23 12:13:40.607
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODE3OTlFRjBDMzNBQjQwODRDNkFEMTFENDJFOTdGAA==	2026-02-23 12:17:06.092
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTJBNkU1N0RFNUMwQkU5RDAzQTM4RDAzQjVCQ0UwAA==	2026-02-23 12:18:45.167
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTgxMDk1QkQ5Qjg1MkU0OTQwQzIyRTIzREU4QTFCAA==	2026-02-23 12:19:15.163
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDcxM0Q1RENGMkM4MTY1OEExN0JCMjlGQzgyMEVEAA==	2026-02-23 12:23:32.708
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDY0QjQ3RkFBOEY1NDQ2NUVFQTI5ODcxQTFDMzQ2AA==	2026-02-23 12:24:47.192
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkUyOUI3QkI1Njk1MDI2RjI0MDhFMTY1MTM5M0E5AA==	2026-02-23 12:25:32.564
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjgwQUM0RTc5MUIyOURCNzNFNkRBMDNFNjQ2Q0ZCAA==	2026-02-23 12:42:07.998
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUYzRUFFQTE3NzZDOTFCNjIxMzI2N0VBNkY1ODk5AA==	2026-02-23 12:43:21.697
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOUMxMEU3RjVFMjM5MjQ3MzkwM0VBNjc0NTgzNTFGAA==	2026-02-23 12:44:57.108
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjJEN0NGOUE3MDI2RjA0ODlFNDMwRjU5N0Q3QjhDAA==	2026-02-23 12:46:18.873
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDREMwMDE2M0U1MTIwRkYwRTE4RjRDRjhBOEQ3N0MzAA==	2026-02-23 12:47:04.267
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzI4RjNGRTAyODQ0MTg2MDQzQUVBMzg2MjAzREFEAA==	2026-02-23 12:52:40.663
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTVBQTA3REY3NUU4NzAzN0EzRDlCQ0E5NTgxODM0AA==	2026-02-23 13:05:12.574
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjJFRkIxOUE3OUFDOUQ3QUQ0QzZCREQ2NUU4MzU5AA==	2026-02-23 13:05:12.856
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTQ5MjQ5NjMyRjI5NTE3MzkzRTIwMkIwOTBENDg5AA==	2026-02-23 13:07:10.877
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDN0Y2MTU0RTYxQTdFRjMyMkVCMzVGMEMxMDA2NEZEAA==	2026-02-23 13:31:10.273
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEVGQTdDQTI3MDNDMzFFMkI2QjBDMjQwNEI1REE1AA==	2026-02-23 13:33:44.732
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMURCMzM0MDc4RjUxNkQ4MjM5MjIzOUFCMjQ5RDEzAA==	2026-02-23 13:39:03.001
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNEEzMzRBNDM0M0U5MTJBMjYzOTdBRTVGOEQxOThDAA==	2026-02-23 13:45:29.836
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDlGRDM5NTZFNUYyOTg5OEE5REMyNkVFMTFENjMzAA==	2026-02-23 13:58:38.409
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODkwODEzQTlDQTRFNEExQTM3M0UyNTZFNDgyQ0RGAA==	2026-02-23 14:37:59.496
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODZFRjUxREE4REI5NzQ0NjkzNkVFMDRGNTYzQ0MwAA==	2026-02-23 19:53:13.643
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDExOEMxNzE4MjQ4MUNBNTc0NzkyNTZGRDA1OTE4AA==	2026-02-23 21:36:16.708
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjQ1RjFBREJFOEYwNzExM0Y0NDcwQjBBQkVDMjM4AA==	2026-02-23 21:39:22.527
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUJFOTI4RUE4QjBGRTk5QzA0NUU3QkQwRUM1Qjg5AA==	2026-02-23 22:04:20.085
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDQzMDRCOTk3NTVEQTc0QTZEQzQ2RUFGQUU1ODQ2AA==	2026-02-23 23:49:36.981
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjYyRkI3MTRFOEU0MDA4MkM2Q0YzNjY2MDQ4MkQ2AA==	2026-02-23 23:49:43.762
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDJFN0RCNzY0QzZDNkI2OTdFQjk0NDUxRjJBQUFEAA==	2026-02-23 23:52:04.249
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTZCNzBCRUZEOUQ4NEI2NjIxQjA1NTkyMEE3QkJDAA==	2026-02-23 23:53:43.536
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTIyRDhCQzg2RkRBMkVFRTZFMjgyRDAxQTk0RkFCAA==	2026-02-23 23:58:13.408
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjBEQUI4OEFGQzZBRjcyMjEwM0FBNDcwMjA2QUY2AA==	2026-02-23 23:59:06.054
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDMyQ0RFMzQ1NzFENTgxRjNGMDA0NzI3ODExRDVCAA==	2026-02-23 23:59:06.381
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEY4ODdERjI3MUFFREZDNkZFNjNEQUQ1RjJGMDk2AA==	2026-02-24 00:02:28.825
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMkNCNTg3QzM4OTE2OTA4REU1NUREOTkzNDY5MDdGAA==	2026-02-24 00:14:41.762
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjA0N0JERDA3NEZBRDU0ODZCNjU2RkQxQ0FFNjZEAA==	2026-02-24 00:14:41.867
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDk2QjI0ODM4MkVEOUU2Q0QyRDg0ODdBRDdBRDBDAA==	2026-02-24 01:59:26.124
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTg5RDc1OTY0Qjg2QzM4NUIyNDlBRUZCRkM1RTkwAA==	2026-02-24 02:00:12.237
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjQ5QkVBRUYyNENCREFFNEZDMDY1QUU4MjIyOEExAA==	2026-02-24 02:26:15.219
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDREUzREY1RTE1QzExNDUyNTVGOURDRjVCRUM0MjMwAA==	2026-02-24 02:27:14.46
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjlDRjEwQzkzODFFMENDODlCQzRBRkMzODc2QzRBAA==	2026-02-24 02:29:13.487
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDN0NEQzhEQzFFMjg4NjkxMjE3QkEwQTdEOUY0QkE2AA==	2026-02-24 02:54:19.585
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0I0MUFGMEUzNUEwQjc3ODBDQUI5REFFNjYxREE2AA==	2026-02-24 03:11:32.391
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEZGRDFFOUNFQkU1OUREODIzNkZCRTU2QjMyNTVBAA==	2026-02-24 03:15:04.381
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDAxMzA4QkY0Q0Q1QjdBNUI4MTFGMDNDRDBFRTk5AA==	2026-02-24 03:16:48.502
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUMxMzczRDlGODg5QzcyNUM3MDJEMTY3QzI5NTRFAA==	2026-02-24 03:20:53.309
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0I3QzFBMEYzQzczQjBBMDBFNjMzMUY0MzJENzc0AA==	2026-02-24 03:22:24.509
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjk5RUJDMTVEOUEyMjEyQ0MzNjA2M0YzNDY0MEVFAA==	2026-02-24 03:23:34.674
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODUwMEI3MDg1M0M2OENEMEFDOUQzQ0JBNUUyNTkxAA==	2026-02-24 03:24:34.755
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTgyRDkyQjAyNjU2QjAzQTc0M0I2NURBQjAwN0RBAA==	2026-02-24 03:25:43.653
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTJCQjg4NUM3MDBCQTk5M0VDQzA4NUIwQzM1QkZCAA==	2026-02-24 03:26:28.002
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjY0NjU0MkNFQUEwNzRGM0U1MTcxMURDRjQxNkMyAA==	2026-02-24 03:29:28.098
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDOEJBMjgxRDhEMjVCN0U3NDYxRjQzRjBGNzY1ODkwAA==	2026-02-24 23:22:31.24
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTA1MzI5N0ZGQTM4NUIwNzEyQTZERDY0RDcxMzVBAA==	2026-02-25 17:28:47.871
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEQyNjJBNzI3NjA2QjAzRTQxODA2MjM0RjM2RDYxAA==	2026-02-25 17:30:27.266
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTBBMUY0NTlGRjdFMkZEQ0NFNTNEQTAxRjNDQUQ0AA==	2026-02-25 17:32:45.129
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDE3NzkxMDEyRTBGMjY0MTdDNjA5MjY1MUQzMDRBAA==	2026-02-25 17:33:42.572
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDQwNzlGQzZCQkVCRTY3OTRBRTgwRkE1QzI0NTBDAA==	2026-02-25 17:35:07.529
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzgwQjJERkUwMDNBQkRBQTZEQkQ2MEZDQ0NGNkU2AA==	2026-02-25 17:36:42.505
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDNDQ4NUQ5MzU2REU0RjhDNjI3MUYxNDA3QUM5NDg5AA==	2026-03-03 12:13:03.087
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDOTE4QUMzN0MxREE1ODAxQzJFNkVBRkE1QjEzOUEyAA==	2026-03-03 12:13:07.338
wamid.HBgNNTUxNzk5NjU2NjA1NhUCABIYIEE1RkNGRjhGRUZBMTgzODRCRTA2NEIzRUQwNDg4REVDAA==	2026-03-03 12:13:36.966
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODUxRTdDQTlFMkVCRTRFRDU2OUFCN0U3REUyRTY1AA==	2026-03-03 12:44:12.529
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBGOTZDOUJEQTk3MzIwMDM4MkQA	2026-03-04 01:12:47.459
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA4QzcxMzM1NDE4QzUyRUU4QjQA	2026-03-04 01:33:04.275
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA5NUZEOTY1RTBGOUU1RkZGRDgA	2026-03-04 01:33:31.009
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBFRjRDNzQ5M0UyMzhCRTgzRTUA	2026-03-04 01:34:47.833
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBCNjhBNDlBRDZFQjI3QzAzRjIA	2026-03-04 01:34:56.379
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA0MTQ1MkZDMTFCNUYzN0EyMzkA	2026-03-04 02:00:18.289
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzREQzdCRTI1QTIxMDdDNkE4QkY3NUJBMUZGRUQwAA==	2026-03-05 02:36:37.107
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTNBMUVEN0I3RkFBMkFDNzk2RUQ3QzIxRjI1QUNEAA==	2026-03-05 02:36:56.674
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzk1MDhCNTE0NjE1QkU3MDJERkUyRjYwNTA5NkNFAA==	2026-03-05 02:37:03.087
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDA1REY3QjE0NDMwRDc1NTU3NTIyRTlBQ0JGRjhFAA==	2026-03-05 02:37:10.259
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTdENzc3NDY1NEU2MDAxN0ZFNEQyMTMxODc1Qjg4AA==	2026-03-05 02:37:15.834
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTc0MjRBNzEzQzkwQUIyNzRGQUZGMjFBRDJBOTBBAA==	2026-03-05 03:08:27.729
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkRENTlERkJBNzYyQUQ1MkRDNkNCQUNDN0Y4NDlDAA==	2026-03-05 03:08:39.334
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDU0OTQyNEZCMjQyRDVCM0FEMEMxMDMzNzYwNTMyAA==	2026-03-05 03:08:54.572
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOUFGQTBCRUIzQUQ1Q0M2MjI3MDIyMkY4REE5RTNBAA==	2026-03-05 03:09:09.006
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTQwMDkzMTVCMDA4RjAwMDEyNkMzNDU2OUNGMzNFAA==	2026-03-05 03:09:12.67
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUU4QjQ0QkNFQUU1RTJCNDg1MDY1MDYwMzk4NDhGAA==	2026-03-05 03:11:58.773
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjAwRjZCQzk3MzgzNUJFMzYyRDdENEY2QzUwODIwAA==	2026-03-05 03:12:27.156
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDlBRjk1MDA5RkQ2ODM5QkM2QjJBQzgxOTZBMTM2AA==	2026-03-05 03:12:30.238
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDIyOThBQTdERjgzREY2OUMxRTYwNDc1NjkzRThDAA==	2026-03-05 03:12:34.371
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkJDMDczMjJCRkFGODZGMTBCODlBREQ0NUM0RDA1AA==	2026-03-05 14:20:33.197
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTI3MDc0NDgzRjZCNTQ4QzE0NTA1NzEwQTZCMzc2AA==	2026-03-05 16:21:58.799
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDNGNTQzMzhCM0FENERCRTg5OURFQkUxMTJDRTRDAA==	2026-03-05 16:22:10.19
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzc3ODQ0QzFCNDMyRTRCOEUyNjE2MDM3MEQzQjE4AA==	2026-03-05 16:22:17.386
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjk1NjJDNkIyQjY0OUM4NzcxOTVBQjE3MkY5Qzc2AA==	2026-03-05 16:22:22.642
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDBGRUM4RDU0RjMwMUYxM0JDNUM1OUU3MjIzNEQwAA==	2026-03-05 16:22:40.113
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNEQ5QURDQTc0REMyRkI4NEEzNjZEMDQyOEMwM0Y3AA==	2026-03-05 16:22:55.287
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkUxMDM0OTJCNTEwRENCQkE2RDUxRTNDM0E4RUE4AA==	2026-03-05 16:22:59.476
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjZFODU4OTVCRkFEM0U1MzE2ODRBQjUyNkNBMkQ1AA==	2026-03-05 16:23:04.777
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTFCNzExQTBCMUY4M0QyQzNDQjc5NTEyODA3OTA0AA==	2026-03-05 16:23:13.126
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjlFNzVFM0JCNkVBOENCOTY0QjIzQzUzOERDQzREAA==	2026-03-05 16:23:18.571
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDc5OUU1OUM1RjE4NjdCMEEzMUQ0QUEzQkVEMzJEAA==	2026-03-05 16:37:09.423
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUVBMDA1MzhBOTk2N0I4QjZEQ0VERDMyM0YyRDBFAA==	2026-03-05 16:37:12.43
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTc4ODJBNEE1OUQxQzQ2MzNGMEMxNTFBQjI5N0IyAA==	2026-03-05 16:37:17.241
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTgyMjY1RThCREEwQzYxQ0QyMTExNkVBOUU5N0RDAA==	2026-03-05 16:37:22.489
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjE0MDRENjkyRTU1M0RGM0QwRTY0MTNBQ0JCRTFCAA==	2026-03-05 16:37:25.119
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNEUxQUM2NzQ3MTREQzZBRkQxQzBDOTMwRkREMzM0AA==	2026-03-05 16:48:29.007
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTc3NDJCODk1MDJBQUZEN0U5MEYyNzg2M0QwRjFFAA==	2026-03-05 16:48:32.139
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzQ4NDc2ODFFMjNERjlDNDMzMUI2RkFDOTc1OTNEAA==	2026-03-05 17:01:52.392
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0Y4OEJDOEIzOUNGODVGREI4NUQ3Qzg5RkM2M0JCAA==	2026-03-05 17:01:55.08
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTUwM0Y4QUIzOEI5NTQ1NzI1QUM5OTFGQUFGMDkyAA==	2026-03-05 17:02:00.319
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDUwNkMwOTE3QkJEMDg4RUUwRjFGNDhBMjVBREJDAA==	2026-03-05 17:02:05.325
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUNFQ0UwODk4NDkwMDI1NTg1M0VFNzg5Q0M0NDJDAA==	2026-03-05 17:02:10.704
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUJENDkzM0U5NzlDOTJENDgzRjQ5QzM4QzcxN0I2AA==	2026-03-05 17:02:27.274
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTEyRTA0RUIwMjg5RUZFODVGMDVCNzFFRjM5ODAxAA==	2026-03-05 17:02:36.066
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzkyMEFEMzkxRDkwRUQ4RDREOTI0MjJGMkM4MzNCAA==	2026-03-05 17:52:22.078
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTZFMzM0QTY1N0M3NjBDMTRGN0U2NUQ4RDI2MTVGAA==	2026-03-05 17:52:26.726
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDEyNkRCRUM1RjczNjk2Qzk0NkJGRjZBQUJFQzg3AA==	2026-03-05 17:52:32.59
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDM5NjAwQjRGRjVGRUZERDIyQTNGRDc0NzlCQTM1AA==	2026-03-05 18:17:13.037
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzAyQUExRTMzQkY3MDFGNkQ5MTc0Njc5MkU4NTY4AA==	2026-03-05 18:17:21.153
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODk3MzMxOENDRUI4MEFFMzU1QkYwMEQzNUQ4QTQxAA==	2026-03-05 18:18:12.316
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUUzMjE0MUI0MUNFMTU5NjcxRjczOUFCODE0NUU4AA==	2026-03-05 18:18:16.927
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0VGQkIxNUMxRUQ0RTU2QjRCRTcyODM1MjZEN0Q5AA==	2026-03-05 18:18:25.012
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTI4QzRCNDMyMDcyMjI0OTAxOEU5QjQ4MjgwNDNEAA==	2026-03-05 18:18:30.566
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMERCM0ZBQjc0MEM1NjQzMzU1RThCRUFEMEI3MTU1AA==	2026-03-05 18:21:28.367
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTAxNDFEQzlDRjdCNDIyMUMyRDU3MTQyQTU5QjA0AA==	2026-03-05 18:21:31.965
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjQzQzE3QkQ1NDExOUE3MzNDOEM1Q0Q1RDAyNUJFAA==	2026-03-05 18:21:42.111
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDU2M0IzNzk1NkQ4QzNDQzg0MTFBRURCMjA1MzQ2AA==	2026-03-05 18:25:18.15
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNURBNkM2MzYwRTU3MEY3ODVDQzRCMzcwQ0UwNURGAA==	2026-03-05 18:25:30.616
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTgzRTRFODQzM0U3QUE4NEY5QkFBMEY0QjBGMjgxAA==	2026-03-05 18:37:20.67
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEIzMEUzQjUyQUMyMUI2ODZGQzFCOURDQzE4MzdGAA==	2026-03-05 18:37:23.894
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNURDMkNFNERDMjVDMTM3MTFEODVCMTBCRTQ0NENGAA==	2026-03-05 18:37:34.989
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzlBMTRCMzFGM0VDMDQzN0U5MTA2MTIzRjlFMEIwAA==	2026-03-05 18:37:42.007
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTE2Qjk4NjQ2NUNDRERFRkJCMjQxNkVEREZBRjZEAA==	2026-03-05 18:39:42.289
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTM1RTA4MzAzNTdBNTlDQUM1MjIzQzc3QzhCRTg5AA==	2026-03-05 18:39:49.375
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDN0Q4QkUxQzBDQzVFODY3MUQxOUY5NUZDMTFDNENDAA==	2026-03-05 18:39:56.572
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTA2OUYxNTREQzRFRjRGNzBGRkEwNzY0Q0MzRjA5AA==	2026-03-05 18:40:02.417
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDk5Njg2MzEwQzE1NDI0QTI5QjBCQzkxOTZBNUFBAA==	2026-03-05 18:41:07.977
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjBCMkY2QTQ4NzNEOTE2M0Y2MTQzQkNFQThGRDZEAA==	2026-03-05 18:41:13.736
wamid.HBgNNTUxMTk5OTkxMDYyMRUCABIYEkZFNTYyRDdCMTYxRTgxRjc3MAA=	2026-03-06 12:44:08.864
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0Y5MzIwNDgyNUVCRTg2MjdGNjUxNDk1MTI3OTQzAA==	2026-03-07 03:03:25.469
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDN0NERjU5QjQzNjA0ODQxNjhFODdBNTUzMUU5RjdFAA==	2026-03-07 03:03:35.745
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUE2NDlEQTg1MEM5REFCRTA3MjFGNzQzNkJGQzBFAA==	2026-03-07 03:03:37.075
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTAzNkE3QUE4NzZCRDg0NDU5NTkzRDVBNTlEMTZCAA==	2026-03-07 03:03:44.5
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEVCRDUyRTU2OUQxNDA4QTA2OTEyMDYxQ0ZERUVBAA==	2026-03-07 03:03:47.605
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDVEOEI3RTZFN0QwRUYwOTYwMzg1NDhDREVDQjE1AA==	2026-03-07 03:03:49.452
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOUJERjM0QkEwQzZGMUM2Qjk3NkU4NUFDOEI1OUQ3AA==	2026-03-07 03:04:36.833
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNEFCM0VENzNEMjZCNTY1MjZCQkUyN0VBMzg2M0JBAA==	2026-03-07 03:04:45.159
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjYxMjgwNjQ0ODc5RkMxNEI0OTM1NzY1Mjk0OEZEAA==	2026-03-07 03:04:53.658
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODU3NjU2NUY5QjhDOURCQjNBQjAxOThDOTU3NzI5AA==	2026-03-07 03:05:09.313
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTdERTY0NjE1MDU0NTQwQUQ1NTdGNkRBQjBCRjVEAA==	2026-03-07 03:05:12.448
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDIxNzRBNERDNzRBMTM0MTRFNUM0NzNBQkVCQzVFAA==	2026-03-07 03:05:15.039
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkFCRjE1M0RBMEI5MDEzNDI2RTUwMTJCQUQwOEYxAA==	2026-03-07 03:05:17.761
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzdBNjM3NzdERkU0QjYzMjc0QkI0QjQ0ODA2RjE2AA==	2026-03-07 03:05:20.839
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOUU0REVEODNDQ0FCMkM0QjA5N0MxODk2NjhEQzJDAA==	2026-03-07 03:05:28.196
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzQ1MDM5NUNDQ0U3Qjc1MDg3NjJDNTIzMEYzMDJCAA==	2026-03-07 03:05:33.681
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzkyNTQ1NUUyMUZBODJDREJCNTc0RDlBMEVCODBGAA==	2026-03-07 03:05:42.5
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUU5RUVDQTQ0OUU5RDdCNDg0Q0Y4QUQyMzdGM0IzAA==	2026-03-07 03:05:51.778
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjg0ODk4MDQ1NzM5Mzg5NTVGMEFFN0Y5ODQ2M0ExAA==	2026-03-07 03:05:56.672
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjUzQkRDMzJDOTI2NDhBNDVBNkZDQjI4RjNGMEREAA==	2026-03-07 03:06:01.263
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUEwQzIyNzY4NDYyMjFDMUMyRjFGRkI0QzJGRUQ0AA==	2026-03-07 03:06:06.894
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0VFNTEzNkJDQjAzNzMzOUVDREQxRkZDOEMzQUNEAA==	2026-03-07 03:09:06.851
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjQxODIyQTUwQkQzRkQyRkMwNjI4NzA2NkQzNkIyAA==	2026-03-07 03:09:35.87
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUM4Q0M5NkNBNTQyQUQ4QTlBNTFENjVEQTk4NjkyAA==	2026-03-07 03:09:51.845
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkEzNkNCNjE2MjAzMkJDOEYyRTg2MTQyRUI1RkM5AA==	2026-03-07 03:09:56.758
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODNERDc0MUI2N0VFMzlGRjY3RjI0MzFDNEM2ODc5AA==	2026-03-07 03:10:02.228
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzA2MjE0RUYyNjY0RkNENkZGMzY1QTdCNzU2Q0Q5AA==	2026-03-07 03:10:06.296
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDREZEQzlGMDMyQzIxNzc1NDVFQ0M3MTQ1N0NDOTE5AA==	2026-03-07 03:10:13.951
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTk0NTFFQTU5RTZGMDBGNUZCQjM0OUUwMUVDODFBAA==	2026-03-07 03:10:34.513
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODM5Qzg2OEY1QzhCMTE2N0IyOUY5MzM1RUNFRDk5AA==	2026-03-07 03:10:39.337
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEY5QThBOENDNjNBNDJDNjhERTY0QUFFQkUyN0M3AA==	2026-03-07 03:10:42.581
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUY3RTdCOEI4OEVDM0VEMERFQTk5QkQ1RTQxQjEwAA==	2026-03-07 03:10:48.18
wamid.HBgNNTUxMTk5OTkxMDYyMRUCABIYEjZFNzEyOEIyMkQ0NzM5NDhGNAA=	2026-03-07 12:17:41.676
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA5NTk2RjZCODgxODNGOURCRDMA	2026-03-07 13:07:43.807
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAzRkQ1REI0REYxMDdBMTM1RjkA	2026-03-07 13:08:09.724
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA1MzI4OEJCQkZENUNFRkIyMzUA	2026-03-07 13:08:39.339
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAxMUI5RDlFRDg0NkIwQ0Y3RDkA	2026-03-07 13:29:19.67
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAxNTkwMzhENDlGNkQ4QUI5MDkA	2026-03-07 13:30:41.599
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBFOEUwODI4Njc1QkM1NEQ4QTcA	2026-03-07 13:30:55.542
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjFFMzk5NjA3RTE5MDkxM0QwMDM3MTIzMjZCQUVGAA==	2026-03-07 13:55:27.226
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMkUzREQxQzBFOUExN0NDMTQ4Q0IyOTYyNkY5MzQxAA==	2026-03-07 13:55:33.648
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUFBQjE5MzU5Q0VCQzM1QzlBN0VDQkJERDM3QTRBAA==	2026-03-07 13:55:41.286
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOUREMTVFRDU1OUY4M0EwQTczRkYxMjEwODJERTE3AA==	2026-03-07 13:55:48.624
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjUxQTc3RERBRTgyODk5REE2NjJERUMxMjExREU2AA==	2026-03-07 13:56:01.316
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMkQ4MDgxNUM2QUFCNkQ5QjQwRTc5QzRGMEQ1Mjk2AA==	2026-03-07 13:56:25.127
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTVBQTg0MTcxRDJCRjlFRERBNTcxQkExQTU3REE5AA==	2026-03-07 13:56:47.861
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzNGMEE0NjZEOTQ1NkQ1MkQ1QTI1QTlBQjlCMUZDAA==	2026-03-07 13:57:51.208
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTcyMEM2NzVFMjkyOTEzMUY0NEIxRjFEQURGNDlGAA==	2026-03-07 13:58:12.725
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0U1MzZEQzQwOTdDRUVCNTc1NDFFREMyQTkzMzlGAA==	2026-03-07 14:00:22.714
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTMxQTI4RUQ1Q0RFQUQxRjQ1N0MxOTBCQTY5MEE0AA==	2026-03-07 14:00:29.364
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjQ2NEU5MzE3NDlEMDE3MTMzMDgzNEQ2QUJDQzQwAA==	2026-03-07 14:00:49.482
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjY4MkQwRjUzNTgzNTk5MUZCNjk0NUE2QkQwQTlDAA==	2026-03-07 14:00:56.843
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTBDRDNGMTc4NzEzQkM1OEVCQ0Q5NTMxN0YyNjg0AA==	2026-03-07 14:01:12.234
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUJBRjk2RTE1NjY1NkVGNzczNzdCREYzN0JDMDJDAA==	2026-03-07 14:01:18.874
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjRDRThFNzFEQjVCQThEMDZGRjQwNjVEQTg0ODQ3AA==	2026-03-07 14:01:34.524
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjcxMTJGODBBMzgxMzlENzk2Njc4Mjc1RTQ2NUVGAA==	2026-03-07 14:01:40.661
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTZCQzcyQzA4OUNDOTkyMkRERDA2MjZDQjQxQjVDAA==	2026-03-07 14:01:48.271
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjREQzBFNzIzREJGODI4M0RGOUMyQUNFOUMyREUyAA==	2026-03-07 14:06:15.816
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0I0NkU3MzU5RTRERUZFMzVCNzkyRTBGOUMwQTUxAA==	2026-03-07 14:06:32.508
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjcyNDNDNDI4MzA1OTA3RTIzRUUwNzc5RDM3MDdDAA==	2026-03-07 14:07:02.243
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjBFQjY3RTY3MkVBOURCQjM4QTM0MDVBMDI2NTc4AA==	2026-03-07 14:07:07.632
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAzNjUxQTVDMTk2MTlBMDVBNDQA	2026-03-07 14:09:27.808
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDY1NzNFNUVBMTE1MUM2OEU2RUY0REMwNURFMEVBAA==	2026-03-07 14:26:36.225
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUJGOUEzODU0NTdBMjk3M0QwNEMxNDJGNzJCRjVCAA==	2026-03-07 14:26:44.447
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUE5M0QxQ0YzQ0MyMzg5MzY5RjhBN0MyN0I2QUZEAA==	2026-03-07 14:26:48.203
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDBCQjkyN0E2NzI3MjgyMDA5MEYxQjE1NTRBODQ1AA==	2026-03-07 14:28:05.327
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDAzRkU1ODI4MjNGRjZFRUI3OEI5Nzg1ODk0RkVGAA==	2026-03-07 14:28:12.351
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTlBRkQ4RTE0MDdENTkwMzA3NzNFNjVEMjQ2NjdCAA==	2026-03-07 14:28:24.148
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjA5QUM3RjQyNjlBRjQ4MTkxQjFDMEQ2RTA3Q0FCAA==	2026-03-07 14:28:41.265
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDM2QTI1RUFDMDRDRTVBRDg3OThBRkQ4RkNBN0M2AA==	2026-03-07 14:29:40.349
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkM2MkJCMEU1QTg5MDdDNTdCNDBGRTAxNjVCNzY4AA==	2026-03-07 14:29:51.733
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDN0NDQzAxQ0UyNzhBMkVGRERCODcxM0QwMjIyNTg1AA==	2026-03-07 14:30:09.753
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDE4NEFFMUNEMkI0REJBMTQ1QjY1NjcwMkU0QTJCAA==	2026-03-07 14:34:09.102
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUI2QUZBMTI3Qzk1Nzg3Q0UxOTI2QzY0NTlFMEQ2AA==	2026-03-07 14:34:15.252
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkY5RUJEQTVFRDZGRDI3QTYzQjNGQzJDM0VDMjM0AA==	2026-03-07 14:34:36.062
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTQ3RTI0ODcwMTRERDlGOTVBREM4RUE4Q0U4RDk5AA==	2026-03-07 14:34:41.752
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRURGQzJBMTE2NzU0RDlGRjBERTM0QTNDMDQ2REQ3AA==	2026-03-07 17:18:21.103
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzI0QkNDQjdDRTBDQzM2NDE2MTE5MzVFMTUzNjgxAA==	2026-03-07 17:18:26.449
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjNBQTIzNzMxQTcyODFGNDA4MTdBRUM4RUQzRTMwAA==	2026-03-07 17:18:45.468
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTM0REVDODdBRjA3QzRGMDg1MkQwQTQ1NTQ2OUIyAA==	2026-03-07 17:18:56.21
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzQyMzY1MTkwODA1QzRBNUEwRjMyMDJDQzAzRjVGAA==	2026-03-07 17:20:03.115
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkJDODlBRTNDOEZCMjI3RjQyMzNCOTJCOUJBNEFEAA==	2026-03-07 17:21:21.904
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTVGQTExOTE1QjYyMUMyNzczRkU5ODhEN0E5RjcxAA==	2026-03-07 18:08:56.853
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkM2RDkyMTRCMjY2MDgzM0IyQjc3ODQ1NTIxQzUzAA==	2026-03-07 18:09:15.819
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjJDMjQ3ODlEQTk1MzI3QjE3Q0I1RjAzNkU0RDQxAA==	2026-03-07 18:09:21.215
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0ZBNzVBMEJDMjA4OUE3MTNDNDNFODk0RUUyODk0AA==	2026-03-07 18:20:55.938
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODVBOEJBOUZCNzE3ODFFMEI0ODAzMDJCNzc1ODU0AA==	2026-03-07 18:21:03.642
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDAxQzU3M0I3Mjc2MTE1N0Q1MjY4NEMwNUZDNjJGAA==	2026-03-07 18:36:45.456
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUU0RDc3RjU5NzYxMTlFQ0ZBQjA3NzRFNUJDMkFEAA==	2026-03-07 18:36:54.572
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUE2NTVGNTY0RUQwRDc4RjdDNTlFRkZBQ0I3QzRGAA==	2026-03-07 18:40:53.998
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTA1MjlBM0I0M0RDQjUzMDBFQjM4OENCRENCRTIwAA==	2026-03-07 18:41:00.709
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzk5MjI5NUYzMzBEQ0I2QzIzMEUwNzIyRTEyQzhGAA==	2026-03-07 18:41:09.24
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTA2RjA4QzZFNjNFQ0IwRUFENEFENDM5MTRFOTlBAA==	2026-03-07 18:41:24.528
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTkwRTM0MDAzOTg2QTg4OUZFNzExNUFEMTNEODVDAA==	2026-03-07 18:50:06.283
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDFFRTI5RkEzNjQ4RDM5MEQxQjkxQ0M4NkQ1OTZCAA==	2026-03-07 18:50:17.816
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDN0RDRUFCQzMyQzhGRDg2RDE5QjJGMTNBMjI0QTc0AA==	2026-03-07 18:50:23.226
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzE3NDQ0OEMzMjNCRjFENjJFMEQ1NEVDQTg3Qzk3AA==	2026-03-07 18:54:14.664
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDY0MzQ2OEJCRjczMTY1MTBGM0FCQTM2ODY1OEU2AA==	2026-03-07 18:54:19.442
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkNBQTM3NjQwNkU2OEIwODE3Q0U0REQ1QzZFNDE1AA==	2026-03-07 19:14:21.001
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0ZENDMxQTBEMUNGQzMzN0QwMUQ3QUUxQTlFRkI2AA==	2026-03-07 19:14:24.839
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDE5MzkzQkQ4QUYyNjI1M0VFMzc0RTc1N0VBOEFBAA==	2026-03-07 19:15:15.401
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTQ5QUI0QTcyOTgzMjg0OEY1QTgxNTc5MDgyMkI5AA==	2026-03-07 19:15:22.727
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTJEN0QyQ0YzNDU3RjNCMDQyMEUyMzM3Rjc4NzI3AA==	2026-03-07 19:15:30.744
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDZEN0E2NDhCMDgxN0VBNTU3MzYxRjVENzlGQThDAA==	2026-03-07 19:15:38.041
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDU2RUZDRDUxOTM5MDlERTVGRjQwRTYxQzMyQjA0AA==	2026-03-07 19:15:52.858
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjcyNUIxQjUzQ0E2MkUzRjREMjgzQ0FFQTZDNTNCAA==	2026-03-07 19:16:01.913
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTE1QUY5MjhFQkQ2RDQ0MjExMzdGMUVCQjdFMTREAA==	2026-03-07 19:19:52.876
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkYzNkMxRDEyRDkxRjBCODg0RDMwREExOTU1RTcxAA==	2026-03-07 19:20:00.354
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjlGOTFBRTlDOUQwMjE3MjRBQkM2MzExMzA3QzJEAA==	2026-03-07 19:20:05.409
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzc5OUZDQjUwQTk1RkZDRTRBOEQxNEMzMkEzQUIwAA==	2026-03-07 19:22:04.066
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODQ2RDRCRUEzRTIzOTNGOENBQzIyREQyNTE0Mzk1AA==	2026-03-07 19:22:08.122
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODAwQ0YyMjIyODA4REZDQTREMDVEOTRFNEQ1NDg4AA==	2026-03-07 19:28:04.642
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTZGRUNGQ0ZGNUEyODdCQjlGRTI5N0MzODMzMTc0AA==	2026-03-07 19:28:11.617
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDhEMDY3N0JGQkQ1QjU5NDc0QzdGMkE0MTI1NzBGAA==	2026-03-07 19:28:15.87
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTc2QzMxNjUxRjFCNjU5RTRBNzQ3NDE1NTcyMzBBAA==	2026-03-07 23:54:51.107
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkI3RUFCNUJCNjlFMEZBQTFFN0YyOUQ3MEM5QTMxAA==	2026-03-07 23:54:59.176
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODIyQzg2NDQxQ0I1MzYxQUYzQURDNjE3QjU0NzlDAA==	2026-03-08 00:09:08.108
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUYxQzdGRTVCRkUxMjIwQzk2OEM4N0ZENTBCNDNFAA==	2026-03-08 00:09:17.467
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzFERTk1QjFEQjNBQzMzQTE4OTA5RERBRTYzMzE4AA==	2026-03-08 00:09:23.939
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjhBNkJFOUIyMzI0REYzREZCQ0ZEMjNBOTk5NEUxAA==	2026-03-08 00:09:29.58
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzIwMzdCMzM2OTRFNUMzRDJFQzhFMTZDODIxNTE2AA==	2026-03-08 00:17:23.318
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0E5OTM5REI5MzZENEUzNjEyNUJFOTgyNTM4N0Q4AA==	2026-03-08 00:17:30.481
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODE4QzkyRkZGQzJBMkMwRkExRDUxRERENDExRkE3AA==	2026-03-08 00:27:07.374
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTQzMkNFREZFREJGOEZGNDlFMTI0NzI1NTY5RjIxAA==	2026-03-08 00:27:18.123
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUE0QkYwNEY2QzNGOUNBQTEzMDY1Q0IzNUNBRUVEAA==	2026-03-08 00:32:20.038
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUQxMUM0QjMzRkE3QzY5QjkzRUExOEM3OTY4NkQ5AA==	2026-03-08 00:32:27.615
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRThDMkI3OERDQjJBQTMyRTNERDA4MjhFRUJDOTY4AA==	2026-03-08 00:33:22.18
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkJGMzgxODU0ODZFOTQ5ODFEMjYwODdERTU0MUUxAA==	2026-03-08 00:33:37.267
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEMyNzc5MUI4RDBFODY0NzZCRjcwRUQzRkEwNzZDAA==	2026-03-08 00:33:40.814
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDJBQjJCNTVCMzEyQjlDN0Q5ODI4QkMwQjM4NDhBAA==	2026-03-08 00:34:10.396
wamid.HBgNNTUxMTk5OTkxMDYyMRUCABIYEkE3MzQzMEFDNDg5MkM3NDQ1NQA=	2026-04-13 12:49:09.88
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUIwMkI0NzQwQkZDMzY2Rjc3OENEMTk3QUZEQzZBAA==	2026-03-08 00:34:15.389
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0Y4MTYyOTIxN0Y0MkU3RUQwODVFNDhEN0E0RThGAA==	2026-03-08 00:42:52.024
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTM2RkYxQjMwQTYxNkM2OEQ5MUZENjgxRjk3MjJEAA==	2026-03-08 00:43:26.921
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEUwRjNEMTExMjZBQTk1REIyRjRDRjg1OEFBMkE2AA==	2026-03-08 01:21:28.177
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODcxNjcwRkQ4QzlDODQyMUZFRUFGMEUwQTdENjZGAA==	2026-03-08 01:21:40.683
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzNDMkRGM0RCMkQyOTc1N0JENTIxODREM0VGMjYyAA==	2026-03-08 01:22:11.143
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjk4REU5RUIxNTkwRERCN0U1QjFCNTgxNkEyRjE1AA==	2026-03-08 01:22:19.837
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkJDNzQyMUI0MjcxNDVGNzI4QzkyMTIzRkRBRDExAA==	2026-03-08 01:22:27.198
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNEFGNzMyQjA0NUQxMjM1RUJEOTM1NEQzOTI1NDkyAA==	2026-03-08 01:36:39.905
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEIxRDlENzVBMUU4OUU0M0Y5RjE1QzhCRkNBNTBGAA==	2026-03-08 01:36:46.284
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzgzOTI5MTY5MjAzQTVEMThGODZCRUMzRjM4REZEAA==	2026-03-08 02:12:29.758
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTQxQkE2NjA3ODg4REFGQ0QyNzZFQzUyN0Y0QkY5AA==	2026-03-08 02:12:34.336
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDYxQzA1RThDQjI1RjZGNjlEOEIzQUM3QkY3OTMxAA==	2026-03-08 02:12:42.619
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0JDMzQ5NUMwRDEwODBDODIxM0ZCRUM2NzFGQzdBAA==	2026-03-08 14:45:41
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTBERUYzRkVCNjBCQTFCODJEMzNDQUEyODcwQUIyAA==	2026-03-08 14:47:22.277
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDRDMkY4MDA4NEI3QzFFRkI1QzBCODM5RjJDQkUwAA==	2026-03-08 14:47:30.616
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDcwNEMwMzZEOUJCODEyRkE1REY3QkM0ODkyMjM5AA==	2026-03-08 14:47:39.43
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODY5NzhCNUZEMUQ4QkU4REFBQjg1MzQ2MTY0OTYzAA==	2026-03-08 14:47:50.572
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUMzRDJFREEzMjIzQUEzNTgyQUY2OEQ0MTkxREQ4AA==	2026-03-08 14:47:56.208
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDc1QURFODY0MDhFOTEyODQ4REM0OEU2MzM2MkZBAA==	2026-03-08 14:48:02.842
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEQyNzI2Q0RFNzdFOEVBMjc2NkExMTUwODQ0NzY3AA==	2026-03-09 00:55:07.641
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkMxNzcyODU1NTQ3QzE1QjE0OTBGNDM0MUM5NzhDAA==	2026-03-09 00:55:27.314
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzdBMzZGRjA3MTJFNTM3NTlBMkJENUI2REU1MDJDAA==	2026-03-09 00:55:32.981
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDkxQjUwRTI5QzdFRDAxQjFBN0QxMEE2MUE3M0IzAA==	2026-03-09 01:00:03.107
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDdCOTlGMDg1NUU1Q0U5NkQ1MjVGREY0QUNFQkI3AA==	2026-03-09 01:00:06.434
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjk0QzE5RENGOTBCNzZDRkQxRUY4NDg4MUY0MkU5AA==	2026-03-09 01:00:12.39
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzc0RjVDRjZFRTBDRjA2NUMwNEEzQzNERjJBNjYzAA==	2026-03-09 01:18:14.996
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRThFOTI1QkRDNzc2OTkxQzM5OEZBQTUyODFDNDZDAA==	2026-03-09 01:18:22.583
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjRBNjFBQUYxQzg5NDczRUE2ODE2QzJCM0I2NTREAA==	2026-03-09 01:19:17.426
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEQyN0NBRDQzNUEyNEI4MDg0QjlEQTE3NTI3RDk0AA==	2026-03-09 01:19:25.282
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDREFFMzQ0QTc2RDlFM0U3RkIxRERDQkIwQzkxOUIxAA==	2026-03-09 01:51:51.925
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkUxNzU3QjkyNzJERDVCOTU5RjcxOUQ5RThCN0JDAA==	2026-03-09 01:52:14.532
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUExM0Y0RTJCQUM1MUFGRThDRENGOEQ2MkNDOTYxAA==	2026-03-09 01:55:51.332
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzVEQjUwREZGMDQyM0JDNjMwMUVENzBGNkRDRkVEAA==	2026-03-09 01:55:59.174
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTEyNkUyOTM0Q0RFNEFERkY3NDMwREYzRDdCMDJGAA==	2026-03-09 01:57:00.444
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzY5RDQzMDg3RTc2RURDNjE3RDQyNTYwQTRGNjRGAA==	2026-03-09 01:57:04.223
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTg1MTQ2MkJBNTA3MzYwRTA0NjZDOTc2RDA5ODc3AA==	2026-03-09 01:57:11.655
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjQ1RjYzQTQ5RjU1QzQxMUFEQjk0NTM0NDBDQTFCAA==	2026-03-09 01:57:17.685
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjI4OEIzMkMyQ0JFNzJBQzdFNDMxMjgyODZDMDJCAA==	2026-03-09 01:57:21.585
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzA3QUEzOTc4NzQ1MjUwN0VEOURGNThFREMwNjU0AA==	2026-03-09 01:58:09.686
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkQwQTY3MUFENEU3NzhDNzM0NEM3M0ZGODk0QkM4AA==	2026-03-09 01:58:26.912
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkNCMzI1M0M2QjUxNTUwQjM0M0ZDMkI0MTAyNUY1AA==	2026-03-09 01:58:34.634
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTFCQzJBNTdDRTNGMzg4MUY5RTQzQTU4ODM1NEQ2AA==	2026-03-09 01:58:38.043
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTZGODZFMEVDRDQ0ODNFNUMwQjQxRDFDRjk5OTVDAA==	2026-03-09 01:58:42.239
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDNDRERDQTZCNEQ2OUNEQTI0QkRCNkMzMUQzRjREAA==	2026-03-09 01:58:46.327
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNERENUFBQjQ3MkQxMTUyQThBMUVCMzU1NzhGOEE2AA==	2026-03-09 01:58:50.103
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzUxNzAwMTk3NzBGNkRGRTMyOTNCRDA5NTRDOTIxAA==	2026-03-09 01:58:53.941
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDN0JBNEM5RDRGOTdFNDcyMEQzOEU2QjczRjYxRDU5AA==	2026-03-09 01:58:57.801
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDEzQkFGNjQ5OTc4MzJGODE4M0U5RjE2QUJDMzQ1AA==	2026-03-09 01:59:17.489
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjQ3NDNBNzQyQzEzOEE5NDE1QkQyOTRFNURCMTcyAA==	2026-03-09 01:59:26.555
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTI4QkZEQTNEMEFDQjE3Mjc1MkY5RTNBRDBFQzZFAA==	2026-03-09 01:59:52.614
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjFBOEUyM0YwODc2Mjc1Njg3RjU1OThFRjZEMjE0AA==	2026-03-09 02:00:06.427
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzhFMzYxMzJFOTY3QzM1ODUzQjE2ODkxNzBDQzVFAA==	2026-03-09 02:07:59.938
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDREE3NDRBNEVFNjlGQUVFNEYwMTE0NzE4NjI5MDFCAA==	2026-03-09 02:08:04.865
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTY2Njg1OTk1REM1MUE3NEI4OEFCMkUwREJGNzg1AA==	2026-03-09 02:08:08.214
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjUwMUI0RTU2M0RCQjFDQzI5REM2QkJDNzQyMjQ2AA==	2026-03-09 02:08:11.489
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUE0REFFQUQ0MTg1ODBGMjQ0QzMzMjlCMUQ1RUQ5AA==	2026-03-09 02:08:30.772
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjIzNkUwMUUyQkM2MzAwQ0ZFMzczNzE0NkFFNEFFAA==	2026-03-09 02:08:37.31
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDREM1QThEQUI1MTEyNDg3RjYyMzk4NjAzNjk5QzE0AA==	2026-03-09 02:08:40.777
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzlGOEEyOTM4MEY0N0MzMEY4MzkxQkVFMkRENTQ3AA==	2026-03-09 02:08:44.544
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTI1NzREQzNGQjZBN0VFOEZBNkEyMEQ3ODIyMTFFAA==	2026-03-09 02:10:50.211
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkQ3Mzc5NjAyOUVBODFFMkRGRDEzNTAwQTkwNUY5AA==	2026-03-09 02:10:56.038
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEM5NjQ0RDExNUZCMDlEMEQ4MEIzNjhCQ0ZEN0YzAA==	2026-03-09 02:11:00.882
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEJFNDY4ODRBNjJDRTIxMEM4MzQ0MTUxOThBMDU3AA==	2026-03-11 02:20:11.426
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEYxRkUzRTk0ODU2NzgyODczQ0FENTFFRkE1RjFGAA==	2026-03-11 02:20:24.93
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjRFQjQyODVGOTNBMzc4NDYzNzE2MDZENTZFQzIzAA==	2026-03-11 02:21:07.522
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOUI0MjRCRUQyMjBFQzc1RDI5MUYwRDVFN0IyNTZEAA==	2026-03-11 02:21:12.077
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEQxRUU4MEM0MTlDQTZDREZCNDQ2OTEzOENCMEJGAA==	2026-03-11 02:21:16.118
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDQ2MDQyMTNDNTRCMjI0QjhDQjgyOERBQkY0N0RCAA==	2026-03-11 02:21:19.445
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0U3RTZGMjM2NDM5RTM0NDc2OEUzOERFM0I4MDJEAA==	2026-03-11 02:21:22.46
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjVGQTAwNzIzMzA0NTA2QzgzRTdCOEM0ODk1RjQwAA==	2026-03-11 02:21:25.634
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTNBRDUwQTNEMjAwMEY4RkJGMDBFRUQ4NURDQTlDAA==	2026-03-11 02:21:36.867
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUNGRDlEOUQ4QkU1QTZFOENGOUJCOTY5ODVFQjk1AA==	2026-03-11 02:21:40.928
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDg5NzhCMTI5RDg3QTY0M0I3M0E1MTMzQTFFNzExAA==	2026-03-11 02:21:49.938
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0I1QUQxREY5MkYwQTNBNDhEQUU3QjJCREMxRjJGAA==	2026-03-11 02:22:12.412
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTRFRkRENDIzNjMyQzBDNzE4MjBERTk5MTI5NjFFAA==	2026-03-11 02:22:16.569
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkNCRkQ5MTZERDNEQzI0NzZEMzQ4QjAxMEFFRUQ5AA==	2026-03-11 02:22:20.197
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDREIxQkFFRDFCMjIzRTZCQzFCNDVDMDFCNDU2NDJEAA==	2026-03-11 02:22:24.238
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkE4Mzk5MjM3RDVGN0RGMjlFMjNFMjAzQzhGQjE0AA==	2026-03-11 02:22:28.29
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTI5NDAwMzU5Nzc0OTZDMDQ0MDQwMDAwMkM3RTY3AA==	2026-03-11 02:22:43.417
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDc3QzVCRjhDMEE0NDM2REIxQzY0RTJDQjcwMjYwAA==	2026-03-11 02:22:44.925
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTFFRDk5RjBBQThFQTNFRDJDOTBDNUFGQkFCRDhBAA==	2026-03-11 02:22:51.072
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTEwNjJCNTBCMEE3MDJERkE2QzVGMzRCRDFFODJEAA==	2026-03-11 02:22:56.212
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTYyQTJCOTVEMDVERTJEMDQ2NkU3NjhFMkJFNTE2AA==	2026-03-11 02:23:00.151
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRERDQkJBMUZDOEU3RThBODA1OEM4N0JCRDFCQzE3AA==	2026-03-11 02:23:05.039
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjlEMjcyRkRCMjZBOUI4NDY1NDNFOUIxN0Y0QUFEAA==	2026-03-11 02:23:07.703
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDU5OTc2Njc0NjkwODAzQjY2Q0RDRUVDMUI5NUY1AA==	2026-03-11 02:23:11.446
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTdCNUFGMDc5RTkzODIxQjRDMzI2RDVGRkE1QTU1AA==	2026-03-11 02:23:14.696
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzMyNkZCRDQ0NjhCQjY3NkUxODMxNUE2QkYyMTI1AA==	2026-03-11 02:23:21.085
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzlCMTk0MzU4N0I0NDVCQTQ5RTI2MDhDQjk5NUJFAA==	2026-03-11 02:23:29.972
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUIxNzVCMkJEOURFMEY4QTgzN0E4MzkzQURGMUI5AA==	2026-03-11 02:23:39.256
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0VFOUNDNzE2OTFEMUJEODAyQUQ2RjJFMjU4RTcwAA==	2026-03-11 02:23:41.736
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUQ0NTRFNUQxQ0E5QkEwRDY4MjZEODYwQUEwQjdDAA==	2026-03-11 02:23:48.139
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0YyQjU1ODZFMTA0NjlBOEVBNzI2RkI1MDA5QkVGAA==	2026-03-11 02:23:51.511
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzdGRjVCMkRGNzEzNjk3QkE3N0M0QTM2REI3REFGAA==	2026-03-11 02:23:57.419
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzI3NUE2Qjk5MzY2Q0VGQzZFNjM1Q0ZCODlEMDBDAA==	2026-03-11 02:24:01.109
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0JBQ0Q3NjI1MDdDQTBGQkFFRURCNERGQkRFNUUwAA==	2026-03-11 02:24:05.109
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0VGNTkzOUFBM0FBMkI1NkQ4NjAxMUFCQzI1QjdGAA==	2026-03-11 02:24:15.016
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzA1RDQ4ODE2NjkwQUYwNTdFRUM2NTYwMjc5REVEAA==	2026-03-11 02:24:18.141
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzk0ODczODhCQzZDREE3Mjg1Njk5MjJDQzc3MThEAA==	2026-03-11 02:24:20.896
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTZFNjFBQzM1NDM3QTVDN0U4RUU3QjExRTE4QjU3AA==	2026-03-11 02:24:23.277
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkJGMUE0QTQwQTI5RjI1QzVENjk4OTVENjc1NTNCAA==	2026-03-11 02:24:26.088
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzBDQUFERjlDNDU2NjMzRDMzQkNGMzhFMjkwQkMyAA==	2026-03-11 02:24:28.754
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODRBOEEzMDY1MjA0OUQ3QTczMkVENTk3MDhCODk0AA==	2026-03-11 02:24:35.288
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkNGOEVGMkNGNzY0MTM4NEFDRDM1Njc1M0JGRTRFAA==	2026-03-11 02:24:37.411
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDZDM0IzNzdGNjk0QkExREEwNjkxMDY1NDEyQjMxAA==	2026-03-11 02:24:40.022
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjI4NDg3ODY5QzY3RUE2RkU1RDIzQjBFMThCOTQ2AA==	2026-03-11 02:24:51.228
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDlENDE2ODM4OTgwODBBQ0RDQTA2QzkyOTM4RjZDAA==	2026-03-11 02:24:51.618
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDc4RUY5MjNBRDJGNEQzNDUxRkJCNzA0NjE3MTUzAA==	2026-03-11 02:24:59.352
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUMxMjcwNzBGRjBGNEE2OUU5RUUwNjVFRTU4RTZEAA==	2026-03-11 02:44:26.147
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDhFRTNBQkNEODc0MDQ0OEVEQzI3NzA1RUNGQkQ4AA==	2026-03-11 02:44:30.912
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDZCN0VDQ0Q3Q0JFMUNCNUFFODZDMkNGOTc4MzlFAA==	2026-03-11 02:44:49.728
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzJDMjQ4NTBFOTQ3MzE5M0EzNjRGOEQ0OEZCQ0I0AA==	2026-03-11 02:44:55.651
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUNBQjNCNDA0RDdFNjM5N0JCQ0IxMjkyNzRBMTc3AA==	2026-03-11 02:44:59.981
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzA1MDlENEQ5OEEyMTlBMEJCNzI2QzYzNDM5QzA0AA==	2026-03-11 04:10:15.377
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTkxNDczQzdFOThFMDIwODBFRTk5RjkzOURBOTREAA==	2026-03-11 04:10:19.374
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUI4QzBDMEJFNENDMjZENTlEN0MyMjdBQTYwMzBCAA==	2026-03-11 04:10:25.113
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUIzQTAwMTM4OTY3MzdEMzAzQTYxRjYxMEY4QzJBAA==	2026-03-11 04:10:29.571
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkEwM0YyMDhBMEFDNUEyQjNCOEEwMjM5NjczQjUzAA==	2026-03-11 04:11:09.699
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjFBQUQ0NjQ5ODQ5ODJGMUI2QzkzRDFFQjVGMjVDAA==	2026-03-11 04:11:12.71
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUI5OTAzMTMxRDhBNTVBQjM3QzJGRDRGNDM4MDlCAA==	2026-03-11 04:11:15.746
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkIxMDlDRjlFM0FFQkU4NTg2QUZGMDlFQjcyQTdDAA==	2026-03-11 04:11:18.756
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzBGRUIxRUQ4MTI0NzE2MkJGQjc3OEFCMzE2OENEAA==	2026-03-11 04:11:21.444
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDk2RDMyODE0ODg1N0IwMTJCMzgyMjA1RkMzNUU0AA==	2026-03-11 04:11:24.673
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzFBODE1N0NDNEIyNDlGN0E0QUE0OUU4QkRDNzAxAA==	2026-03-11 04:11:32.191
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTFDMTY1QkE1QTJCM0U4RDRGMERDNEJFNTNEMTFCAA==	2026-03-11 04:11:33.372
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDM4MEI4NTdFMjA5RTBGMkM2RDE2OEQzOUYzODZFAA==	2026-03-11 04:11:39.794
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0FDMDAxMzU2RTMxNjY4NkMzOTlBNEI1MjZBQjBEAA==	2026-03-11 04:11:41.098
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjREOEQxQkQwNTcwOTU1RkVDRjA4NDM4OENGOUE4AA==	2026-03-11 04:12:13.285
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTdCOUIxQ0QwQzUxRTEwRDMzNjNFQkVEQjJFRTQ2AA==	2026-03-11 04:12:15.033
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEIyMzQ2OTg3MjUwMUU2RkVCNzg0RTBBRjAxQjI2AA==	2026-03-11 04:12:18.224
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDhGMDU5NzVCMjRBNUU5OTY0MzlGNUU2NjhENUI4AA==	2026-04-01 14:14:50.952
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTE1QzdFMjI1QkUxMkIzMzZDRTIzQ0VCMEExMjU2AA==	2026-04-01 14:15:31.342
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjgxQUZCMjAxRTI0OUIyOEIyQTY0REY5QTZDMkY1AA==	2026-04-01 18:43:16.397
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAwMTg0RkZFRjc3OUNBOTIxNzMA	2026-04-02 23:47:13.451
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAwNUNENzUxRDU2MTk2MjgxMkYA	2026-04-03 00:03:41.693
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA5RjY5NkYyOTNFOTczQzhDRUQA	2026-04-03 00:04:40.26
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBCRkIwODZCNDBDRkFGM0ZCNTEA	2026-04-03 00:06:57.425
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0Q0OUVDNUQxQTg5NjY1RjNGRUI0NzU0RTg1MzAyAA==	2026-04-03 02:37:32.78
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjREMTkxNTBGMEMzQjY2MDUwQTE5RTg4RkU2OTJFAA==	2026-03-11 04:12:21.131
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjI5NTkwRUVCODY2OTJDNUNBRkJFN0UyODRBNzc4AA==	2026-03-12 11:25:33.031
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOUIxQTNBNEE5OEVGNDM4RjY3OEMwQjQ1REI4RUE3AA==	2026-03-12 13:24:42.04
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDMzgyNjA1QjFGNDE0QUQwREM2NTNBOThDQUI0NjZDAA==	2026-03-12 13:42:13.312
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjAxM0UxOTE5MEJGODY3RkE5MzRGMUQ0MTExREMxAA==	2026-03-13 00:50:38.576
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTJENjk3Qjk1RTNGNzE1QTQxRDQ1NDkxNzE3MEFEAA==	2026-03-13 00:56:08.246
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkFDQzRBQ0ZBMUM1QUY2OEE0RjM4ODQxM0NGQTVEAA==	2026-03-13 01:01:28.279
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDg3MEFFRjU3NjBEMkU1QTM4MUM2NEUyM0MxRjM2AA==	2026-03-13 01:01:46.749
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzIwREEwNkQ2NDE5NzNBOTg5NTFDM0IwODBEMDJGAA==	2026-03-13 01:31:06.157
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEUyOTZBMzlENzczOTE2RjZENTA5NDQ0RjJFNzUxAA==	2026-03-13 01:35:04.299
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA1QURCMENFMDQ4MUM0RTk2MEYA	2026-03-13 16:08:57.728
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBFMERGNDE2Q0I5MEVBNDMyQkUA	2026-03-13 16:11:58.555
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAzM0IwOTk0MDU4REJDMzdCM0QA	2026-03-13 16:12:48.711
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA5ODNDNDFGODFDODIyNUVDQTEA	2026-03-13 16:12:52.545
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBGMjM2QTRGQUMzNEU2MTAwNUIA	2026-03-13 16:12:56.105
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBENzI5NzQ3OEVCMDZDODlEN0YA	2026-03-13 16:12:59.459
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA1MDBBRDQ2Qzg4NDAxQjNCMEUA	2026-03-13 16:13:01.586
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAyRDIxN0Q5NDFFQ0MwOUMxQjMA	2026-03-13 16:13:04.061
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA4RjlFNkI1QzA3RDBBNTVCNzYA	2026-03-13 16:13:07.638
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA0MjI0QkQyOEEyODkyMzNCODUA	2026-03-13 16:13:10.124
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA2OTQ5QzU1NDA2N0YzNzQ0MTEA	2026-03-13 16:20:39.954
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA4QUY1NDIyNUJDOEQ2NzgyMTEA	2026-03-13 16:20:56.233
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzI2NTNBRDcwQTZDNjMwQzAyRkJBOTcyQkE4NkFBAA==	2026-03-14 14:36:50.672
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNEIyNzFCRTBFNkY4OUFBN0I3QTkzODBEMTA0Qzg4AA==	2026-03-14 14:40:43.515
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA3QjNERDdBQzI4NzE0MjA4MzkA	2026-03-14 14:42:52.044
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAyNjQ0OTEzOENDNUZFRUJCNzMA	2026-03-14 14:43:09.045
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA1QTExQjhGREVGQzNEMTRDNTkA	2026-03-14 15:10:22.432
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA2M0YxREZEMzc1OTdCRDBDNEMA	2026-03-14 15:10:37.078
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA3ODA2MTlEQzg5NkIwQTFDRkYA	2026-03-14 15:57:45.964
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAwQUQwMThCRTNDNUMzRDE0MzQA	2026-03-14 16:07:08.72
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA4NTE1RUJCMTlCN0Y2Nzg5QUUA	2026-03-14 16:07:34.555
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBDNTEwNjMxNDlCNkQ5RDhDRDkA	2026-03-14 16:26:29.645
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBDOTJDREQyNkJGRUQ2QTY0NDYA	2026-03-14 16:26:41.397
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBBQURGMkNENkY1MDY3NDM5MDQA	2026-03-14 16:26:46.221
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBDMURFQUU1MkQ0NDUwOUIxRDUA	2026-03-14 16:26:50.998
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBCOUVENzNGOUJDMzMzNjZDNjgA	2026-03-14 16:26:56.656
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBFOEVGMzY2NkU5MDQyOUNCNTAA	2026-03-14 16:27:02.918
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA1RjY3NUNBRTBBMTg2QTEwQzQA	2026-03-14 16:27:37.888
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBGMzdCNzg5MkY0NkNCM0ZBNEQA	2026-03-14 16:36:16.866
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBGNjc5N0M4Mzk1RjI5Qjg5NEIA	2026-03-14 16:43:53.033
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA2MDQ1RkU0MDQ2Q0U4RjZEMDQA	2026-03-14 16:43:59.018
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAwQjMxNUQ3OUY5MjgzNUUxNzkA	2026-03-14 16:44:18.196
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBGRUZEOThDNzBGQjRDQTRFQzgA	2026-03-14 17:27:22.608
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBERUIyMDQ4N0FFNDUzM0Y4QjgA	2026-03-14 17:31:12.039
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBDOTA0N0IzNDAxOUY3RDBCRTAA	2026-03-16 01:18:30.742
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBDMjE0MTNGMEQ0Q0E0RjhDMjgA	2026-03-16 03:39:09.204
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAzQzc3OTVEOTU3NzhDNEVGQzUA	2026-03-16 03:39:47.473
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBDOUUwMkJGQTA1NzE5M0EwRTIA	2026-03-16 03:39:55.953
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBFRDlENDBCNzk0QjA1MTIyQzAA	2026-03-16 04:32:35.214
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAyQjhFNTU2OUIxOUFBQUVBMjQA	2026-03-16 04:33:02.528
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAwQzdGNDkyRjEwQjE1MDM0RjYA	2026-03-16 18:43:12.549
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA1NzUzNkM3RTRFMTY1RDIxMEMA	2026-03-16 19:04:38.733
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAxOTgwRkRGNjg3QUEyMjE5QTEA	2026-03-16 19:16:14.441
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAzNjUzQjQxRDA1NzU3RDQ0RUMA	2026-03-16 19:29:40.064
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA2QzI3OTVCM0JCNDI0RENFMjgA	2026-03-16 19:30:17.537
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA2MDIzQkJGRTk3QkM5MTg1NjgA	2026-03-16 19:30:51.244
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBGQjVBMUE0N0RCRUVCRTgwRjAA	2026-03-16 19:44:16.051
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA3RkQ1QkI0MDBCMDE1QzEwRTQA	2026-03-16 19:44:29.166
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA0OUYyQUEyNDQzMzQ4QTAwMDkA	2026-03-16 19:44:53.585
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA5NDc0RUZDNjI3NEU0Qzc3Q0EA	2026-03-16 19:58:30.476
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBGOUE5RUU3RUVDNDY2MjU5QzkA	2026-03-16 19:58:52.488
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA4OEFFRTRCMzcxMjU4OTQ2QjcA	2026-03-16 19:59:04.276
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA0Nzk5ODVGMTk1Mzg4Njk3NEYA	2026-03-16 20:00:35.873
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBGMjI1OTMwNzVFOUY5Q0Y5NDUA	2026-03-16 20:05:51.961
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA2OEU5QURDQTI0OTJFMzIxNzUA	2026-03-16 20:06:02.254
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBDRDVBRjQ3QkFEQzhCM0FGMTYA	2026-03-16 20:39:31.53
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA2QTQ4NkFGNEE4MjBGQ0VERTgA	2026-03-16 20:40:18.127
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjFFMkZCMEE3NTU4RjYxRTYwMkM3OUIwMThCOERGAA==	2026-03-17 01:14:30.237
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkYyNjA5MTUxQjgwNzlBMkFBMDMxNEUyRjM4MkVBAA==	2026-03-17 01:45:26.646
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzI1MEQ1RDRDQTZCQjY2M0Y2QkFCMDY3MDI2MzA2AA==	2026-03-17 02:00:09.032
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTVDQ0E2ODUzNDQwQTRCREEzMEMxMEI5NjM3ODZCAA==	2026-03-17 02:00:12.723
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzE5ODY1RTA2NDBDNzY1QjlERjQ3RUQzMUIwRjEzAA==	2026-03-17 02:01:54.949
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQURCMzkyQjFEQzNGNDJCRDcwOENFMEQyMjJCQTI0AA==	2026-03-18 13:10:39.553
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjQyN0VEMjRBOUM0MTE4MDUzQkNBNEZGMDcyOTJCAA==	2026-03-18 20:39:27.719
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTcwNUYzRUZFRDEwRUIxMkREQ0MyOEFFOEY2QjM2AA==	2026-03-18 20:41:55.097
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMkY2NjdBNjcyMzhEMzkzNkFDMkFFQTI5NDMyRUZEAA==	2026-03-18 20:42:29.481
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUZFMTBDNjEwMkMwMUQ5NzEwQzgyMkFFODg5QzhGAA==	2026-03-18 20:43:09.568
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUJGMDk5MUU4MEIyOUE5MUNDQTgwNUYzMTU0NEY3AA==	2026-03-18 20:43:43.98
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjM3NjIxRUMyOUU4OTUyQzQ5NEY3MDI2OTE2NUEzAA==	2026-03-18 20:44:28.187
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNURDODdBRDhCMjdENjFEN0Y3RUZDRjkyQ0I2Nzk1AA==	2026-03-18 20:45:41.411
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODZGNTVFQzYxOUJBMDA5OEQzMTZCODFEMzQzODJGAA==	2026-03-18 20:46:41.73
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAyQzE4QkFFMTREQ0E5RTBGQzYA	2026-03-19 00:02:55.819
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjExNjU3OUEwRUY5ODhCQUJGQzFCNzM2RTNCNDMwAA==	2026-03-19 00:15:18.087
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUQ5RDBFQUM0MTU0OUZDNzFCOUE4Q0ZFOEQ3Q0EwAA==	2026-03-19 00:15:23.983
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRERFODY5N0IwMTRCQjIzNERCOEFCREVGRUJENzY0AA==	2026-03-19 00:16:01.643
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjJENTEwQjVGRUI1MEUzOEY1RDc5RDI0MTNBNUU5AA==	2026-03-19 00:16:13.991
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzVDQUVFQzk1QTdDQUZCQkE2RTQzREM4RDZFQzFCAA==	2026-03-19 00:16:29.495
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDQ3NDUzQjk0QkQzOUNERjIxOTM2NUI3RjdGRTJBAA==	2026-03-19 00:16:42.851
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkY5MkVBMjVCNUQxMTQzNTg4QTA3NTE2NzdFODMyAA==	2026-03-19 00:17:20.642
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjEyNjYyRDAzMjQyRjM5Q0JBMkIwRkE3MjIzMkYzAA==	2026-03-19 00:18:07.674
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0EwMEY5NDI2QUZGN0U1NzJGNkRBMjlBMjMxRkIyAA==	2026-03-19 00:18:39.648
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDRUNFREQ0RENBNDAyRDg0MzhDNjYwQTAyRTYxNjA1AA==	2026-03-19 00:42:04.962
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDM0M5RjREQjZCMzVGNkQ3MTc1RUZBMUNEQUI5OUIzAA==	2026-03-19 00:43:35.031
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDQzAwOTk3NDQ4Q0UzMUUxNzE2MTQ4MkQ1NzBGRTJCAA==	2026-03-19 00:44:01.591
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDNkM2Q0I3QzAzNEMwMjk0NkExRThFMTFBMzM2RjM1AA==	2026-03-19 00:44:22.347
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDQkY3OUEyQjM3MkE4QjZFNzEyREQ2QTM3REI2MkMxAA==	2026-03-19 00:44:39.118
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDRkFFMjU4RTI3RjQyMzc2Mjg5RDlBQTg2NjI0NDVGAA==	2026-03-19 00:45:09.147
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDRjIwOUYxRjVCQkNDQ0ZDRTU5MDU4MDBENjlEREMyAA==	2026-03-19 00:51:20.738
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDNTZGMUZCRThGRDgxN0YwQTIwM0JGMUNBQ0JFOUJFAA==	2026-03-19 00:59:40.328
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDQUQzMTAzNDZBQzlCNTkwRTRDQjExRDM4NkE1MDU3AA==	2026-03-19 00:59:42.523
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDOTVENjNFOTUyMzg1MjcwMkY3NjZDQzUyQTNBRkM3AA==	2026-03-19 01:00:29.022
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDNDEyQ0Q0OUE1ODM0NzE0MTg4NUEwQThBOUJDRkE2AA==	2026-03-19 01:00:55.149
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDM0Y2NUVCMjQ1RjdBMjA2RDMzQzQyOUQzMDg5OUI3AA==	2026-03-19 01:01:27.051
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDRTI4MDk0NjUzMjc2QUNGRThFOTgxQ0RFNDRFQjlEAA==	2026-03-19 01:12:39.452
wamid.HBgNNTUxNzk5MTA5NzIxOBUCABIYIEFDM0UyQUFEMTJFNTNGNDFBQkU1OTUyOUE1ODMzRTQ5AA==	2026-03-19 01:13:11.401
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMzMwRThDNjI1Qjk0OTEyOUJDQUVEMzcwNjg5MUI2AA==	2026-03-19 01:31:48.654
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkVFNkRFMzBFMTc3NjIyNDczOUJEMzUxN0E1NkY4AA==	2026-03-19 01:32:32.07
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjMxM0VBN0MwQ0FBMkUxMDk0RjlDMEIxRTcyODI3AA==	2026-03-19 01:33:01.932
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzk4OUVEN0FBQjk5Q0MzMDM3MTNFOTc5MzU1OUZEAA==	2026-03-19 01:34:00.539
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUY1QjlEOTk0ODk3OUYxMTlCQjhGNUI4OEVFRDMxAA==	2026-03-19 01:34:35.829
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzU0N0NCQUM1RjQ5RkEzQTI3MTc0RUQ1ODgwNTY3AA==	2026-03-19 01:35:27.796
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDQ0OEQ3QzgxMDZDRDMxQTgxQzI4MTczM0RFODg2AA==	2026-03-19 01:36:19.772
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUQ3RERBRUQ0OTQ0NkI0QkQ4QzI3NTY4OUU5REY3AA==	2026-03-19 01:37:01.547
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDgxRUMxMDU3RDAzMjU2MjUzRDVDNzdBNjJBQ0RDAA==	2026-03-19 01:37:29.465
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMEU3QkQyQzkzMDZCRTM3MjEwNjkyRTU5N0JFMUI3AA==	2026-03-19 01:39:07.286
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDk5RkY4NjUyRkYxREVCNDUwOUE5NUMyNDM0MzZCAA==	2026-03-20 01:56:07.935
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDdGOUEyMUU5QzdEOEY3RTdEMkQxNUU3REQzQTQzAA==	2026-03-21 03:05:04.218
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzcxMDRCRkMyRDA5NDUxRjM0QzU3QkU3RTUwMDA2AA==	2026-03-21 03:22:56.678
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0NGNkU3QUNBMjBFNEE5OUQ5MTk3RDM2QjNBRjlGAA==	2026-03-21 15:23:58.575
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjgzQjhDNzM4NDJGOUZCRjA2MjRDQkIzODg4OTg2AA==	2026-03-21 15:24:05.278
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTk4QTFEQzZDRjYzOTJCNjE2QUYwMjNDMzQxNDRGAA==	2026-03-21 15:28:30.279
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjU4NTY2QUUyRDVDRUMyNDcwNUEwNTY2ODlGQTk5AA==	2026-03-21 15:59:39.425
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjFEQTg1QUE5NUNGRDQyQTI0OTE4QjA5RTY4NUZEAA==	2026-03-21 16:01:27.159
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkFBNDMyQjU4Q0MwMDA4MEVGOEFFMUM1NDM0MUM3AA==	2026-03-21 16:02:18.013
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUQ0RkI3NTcwNUQ2MDIzNEM1REVGRUFFRjdCMkYwAA==	2026-03-21 16:17:51.952
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkRFN0Q2ODRDQTBDNzY4MDBBMkVFQzBFRUNGQTcxAA==	2026-03-21 16:27:34.394
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTQ1QTE4QUUyRUUzNDI5NUIwQ0NENTI5Nzc4QkU4AA==	2026-03-21 23:47:01.976
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkUzREZGNjJBNzg1M0QzNDhCQUM5NzU4OUVGQ0JEAA==	2026-03-21 23:49:04.242
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzZENTE1MjMxOEI2QzMzRkUwRDhFMEYyNTY1MjI1AA==	2026-03-22 00:07:16.336
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDg4NDVGRkNGN0VBN0QyREQwREY4MEI4OUFBOUEzAA==	2026-03-22 00:46:31.146
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMUI1RUE2QUY1OUZFMTdFRTBDRDRGNzY4NjE2MjdFAA==	2026-03-22 00:47:15.479
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMjU4QUQyOEYwNEZCMjM4QzdBQUFDRUM1REM2ODE3AA==	2026-03-22 03:26:41.733
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDN0I1MjhCRTYyMkFEQzM1M0M3NzczNEUwNkM0MTlBAA==	2026-03-22 03:33:35.087
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTY4MENCOTQyNDYwREQ3OEQwMkREQjI2NjQ0MEUyAA==	2026-03-24 00:10:00.846
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzRGREQ5NzUxQjkzMTVDM0FFRTE1N0M2NjUzQkMyAA==	2026-03-24 00:10:43.479
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDI1MTNDNDI1QjA5QTY5MUE2QUE3OTFBQTA4NUJCAA==	2026-03-24 00:12:03.506
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODVBNTlGMkUwQUFCRkUzMTc5NzQ0NzcxQ0I1NThEAA==	2026-03-24 00:18:34.323
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkQ0NEI1NzEwNzkzN0FBOTU5MzAyNjlEREIwQjFBAA==	2026-03-24 00:29:44.143
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQUQwMkY5MTk2MTFEQTc3RDRGREZBODY1RkQ2QkM5AA==	2026-03-24 16:36:45.223
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkU2MkJGNzA0RkY3NzRCRTU1OEQ4REUzNUY2QUZCAA==	2026-03-24 16:36:57.369
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjIzQTY2NUVBRjEyQkIxNEMxODkxM0IxNDkwQzIxAA==	2026-03-24 16:37:15.06
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDREM3M0RDREY5MEMwQzQ1OUI3MjgwOURCQTQ0NTU4AA==	2026-03-24 16:37:49.301
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDREZGRjRFQzYxNjVDMkI4RDMyNEUyNjEwQUY3RDcyAA==	2026-03-24 16:39:40.676
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODFEMjczNDU3ODdFQTlEMzhDQ0E4RUNCNzg4NDI0AA==	2026-03-24 16:39:54.916
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDdDODAyN0FCQ0I2QzE5OTQxNjlCNTdCRTk2NzRFAA==	2026-03-24 17:09:42.129
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRTI2MUVCMzNDQzdBOUFGMENGQkRCMEE5QkE1NDA0AA==	2026-03-24 17:14:07.994
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNEFEMzczOENBNzVFQkZGODY0NTkyRTg0MEFBM0IxAA==	2026-03-25 00:11:04.313
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDREJFRDRDODg1QkZCRjg5MEQ2NTdBNURCMTNBN0M3AA==	2026-03-25 00:11:05.617
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0Q0RTk2MjIzQUI4Q0REOEM3OERDNUVERkIzMkU4AA==	2026-03-25 00:11:06.056
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTgwRENDMEJFMjVERTRCQTRGNzhBNEVCMjJBQURBAA==	2026-03-25 01:01:14.169
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzlFNjA2OEEyMkJCNzk1MUFEM0VCNDg2Mjg3Rjk3AA==	2026-03-25 01:03:19.677
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEYwOTEwMjEwNzlEQTY1QTdENTJFMzJFRjAyRkFEAA==	2026-03-25 11:58:24.372
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0NBRTRDRURFMDBBRTQ2QTIxODNCN0NDOTg1N0FGAA==	2026-03-25 13:03:07.906
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMkFENzE3NDdENzE0OTA1NkJCNDRDRTY1M0NBODg5AA==	2026-03-25 13:03:11.629
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDZCMUU0NEYzMDM1QjI5MDdBMzI0MjIzQzg5NzU0AA==	2026-03-25 13:03:38.987
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTAxOUYwQkMwQUM3QkNDQTRFRjNERENEMkQwQTFFAA==	2026-03-25 13:03:43.492
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQjQ2N0UxMzg5MUM5NTRCMjZBRTY2QTU2NzY0QzlEAA==	2026-03-25 13:09:53.07
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDN0EwRTVDQzMzODdGOUUwRjlDRUE1M0Y4NzJBMzc5AA==	2026-03-25 13:09:55.507
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0M1MDFFOTI4OTQ2RjBFMTUzMjUyQzQ1RTFFMzRDAA==	2026-03-25 13:10:03.686
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDU4RTdFNDlGNUEwRTQxNTFGODQyODk0NjZCOTM3AA==	2026-03-25 13:10:08.151
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTM5NTg1QUUyQ0YxM0YwNjY1NkJFMEQxNEI0MTMxAA==	2026-03-25 13:10:15.717
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMDlBRkMwNjYyM0QyODYyNzRGNTU2NTJCMjJDRTEyAA==	2026-03-25 13:11:07.187
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0ZBRjNBNDRFNDFEODY5NkEyQjNCRjlENUVENUMyAA==	2026-03-25 13:12:08.894
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNkNENTlBNTUxRTc5MjJDOUFCOTY2Q0Q1MEZDNDVBAA==	2026-03-25 13:13:38.876
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDg5N0YzODFBNkUxRkQ3NTg0RERGQjdBNzg1QzM5AA==	2026-03-25 17:20:45.178
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRUI4QjlCMUNDQjNDN0YwNDYwMzk4M0RFM0JBNDZFAA==	2026-03-27 22:49:44.785
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAyMEY1RkQ2NTlGQTE0RTVCNkYA	2026-03-27 23:14:18.243
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA2NjlBNzc0NjhDQzEzOEZCODIA	2026-03-27 23:16:02.326
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNjRFM0Q1RkQ0MTAwMjAzQTI5MzI5QTFFNDA3QjM4AA==	2026-03-28 00:47:21.04
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTk1MDA2QzZGOUIwRUUzQjFCQ0JFRUJEQkJDMDg1AA==	2026-03-28 23:20:17.786
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA2NURFRTJDQ0M1QkU0QTI0MTEA	2026-03-29 18:07:40.597
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBDNTM4RDczRjdFMDkwOTFFMzYA	2026-03-29 18:08:12.353
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBBNTgwNDFGQjE1QjZDQ0IzNkUA	2026-03-29 18:45:12.375
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjc5NDQyMjY2NzZEMjcyMUFBM0VDODU5REQ1RDg5AA==	2026-03-29 21:18:16.752
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0NGQjY4REE2RTVCMjc4OEFBOEMwRUJBOTgzRjZCAA==	2026-03-30 01:39:17.902
wamid.HBgNNTUxMTk5OTkxMDYyMRUCABIYEkYzQ0ZCNzlGM0JERDRDN0FCMQA=	2026-03-30 14:57:10.685
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTg4NjlCRENGMUEyODBGQkFBNzczQ0RFQzJBNzM4AA==	2026-04-01 00:34:18.34
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA4MDg5NjgxM0I0N0FBMTZCRUMA	2026-04-01 00:50:38.846
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA0NjQ4Qzk4MDZFMzEwRkRGN0EA	2026-04-01 00:51:24.014
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA2NTM0MEM4NThGMUVGQkZDQkQA	2026-04-01 01:58:30.599
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA0OEZBQ0E5MUM5REE1QjhDNTkA	2026-04-01 01:59:18.829
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA5NEZCRkQyMDFCRERGNEVDMUEA	2026-04-01 01:59:53.701
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA3RTc3MzYwNDcyMDEzQ0YzMEIA	2026-04-01 02:00:28.71
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBCRjczRUMyQjIxODAyRjg3N0EA	2026-04-01 02:01:18.418
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA2OTA5NTg4ODAwQjhGMjdDQUIA	2026-04-01 02:01:55.012
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA0MTk4ODgwOUFFMjdFMjYzMUYA	2026-04-01 02:02:58.502
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA2MjY3NEIzQTI2OUEwMkUxRTEA	2026-04-01 02:05:10.838
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBEODU2NzA3N0JDNDc5RDU4NDIA	2026-04-01 02:07:06.461
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjBCMUY2REJBNTRBRjEyMzdDNzEA	2026-04-01 02:08:08.115
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOEQ0M0E2Q0ZEOTA2QTZDOTlFQzFBREM5OEZGREYzAA==	2026-04-01 14:03:20.722
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzlBMUFBRjZGMDBENTZGOEIzNjdFQjI2N0NBRDhFAA==	2026-04-01 14:03:47.759
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkMwMUVBN0ZERjdBMUU4N0VDMjc4MEQ3REJBRjcyAA==	2026-04-01 14:04:08.857
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQThCQjAzNDcyQUU3N0ExRkExRDkyMjcxMTIxMERFAA==	2026-04-01 14:04:47.557
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDM0MyRUI5MzgzNjAyQkFCRjIxQjg0MDMyRUEzRTI4AA==	2026-04-01 14:05:26.803
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDNFQUM1NzhGMTZBOTRENzQzMDNCMEYxRTRDMTQ0AA==	2026-04-01 14:06:18.266
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRjExMjA0NEYxMzY3QTY0OEY3NjJFQ0U2QjdFMTgzAA==	2026-04-01 14:06:38.616
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNTQxRThFM0U3MkY5MTJFM0NCMDFGNDQzQTlCODAxAA==	2026-04-01 14:07:12.487
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTZBREZFNzNFNzk3Nzc1ODYwRkY2RkI0N0NCQkJEAA==	2026-04-01 14:07:34.938
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNDlDQjEzMEQyNEMzODc2RUVBNUJFODM4QUFDREY4AA==	2026-04-01 14:07:57.309
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDMTQxQzlFRkE3QzY1RTc0Q0ZENzE5Q0QyRUREMEQ1AA==	2026-04-01 14:09:27.456
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQkQzQjI5NkExOEVCNEMzNzVGNUVEOEYyNTU5NjI5AA==	2026-04-01 14:09:49.861
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQzA4ODcxOUVENkQ3N0Y1QzVDNjk4NjVFNTUxMzA0AA==	2026-04-01 14:10:20.492
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDODZENTU4NzNFRjlDNEZDQjJFQTk0MUE5NzUyNDczAA==	2026-04-01 14:10:48.42
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDOTYwODRDMEYzMzZGOUEzNjI3M0UyMzhDNDNFQjI2AA==	2026-04-01 14:12:36.243
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTQ5OEFDRUREOUQ1MDIzQkY5RkJDMDVBMDZDREY5AA==	2026-04-01 14:13:04.811
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNzg3MEEwRTJCNDI5RUJBRkFDQTA1Mzg3MDk4NDk4AA==	2026-04-01 14:13:26.99
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDNUQ3MTgwRDY0RjA4ODNCRUNCMjM0Njk0QzJBRjRBAA==	2026-04-01 14:13:52.274
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQ0UyQzM2N0Q3NUFEREIyNzUyNDhBMkNGODc4RDJGAA==	2026-04-01 14:14:15.273
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDQTI5RUU0MzcyNkNBNTBCOTY0OENERkY0ODBDRkRBAA==	2026-04-01 18:19:04.877
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA5RjlFQTE3NzI0RjFCNjM4RTYA	2026-04-02 23:42:11.148
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA3QTg5NkIxNUEyNTMyOTVCOUUA	2026-04-02 23:43:42.862
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA0RjQ0REM5OTg2REMzNDlENDEA	2026-04-02 23:44:40.319
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjA5NDE3OEQ1MTNENTJGMzg1RUIA	2026-04-02 23:45:37.094
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYFjNFQjAzRjUyN0JBQjM0MEVBMzMzQUUA	2026-04-02 23:57:12.019
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRDhGNDZCNTQyMkE2NkZFRDkzQjdCRkVCRTQ4N0MwAA==	2026-04-03 02:36:31.728
wamid.HBgNNTUxNzk5MTA5MzkyNxUCABIYIEFDRkQ0QTNFN0ZEMDA5RDJFQjNDM0E1OEQ3RDM0Nzc1AA==	2026-04-03 14:13:34.311
\.


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: ajsmartins
--

COPY public.products (id, name, description, checkout_url, benefits, keywords, sales_funnel, triggered_funnels, tenant_id, "createdAt", "updatedAt") FROM stdin;
4fdd4dd2-0fe8-41e0-82da-28d85b285862	Martelo V8	Equipamento robusto para disfunção erétil, ejaculação precoce e melhoria da performance sexual.		{"Retarda a ejaculação","Aumento do tamanho e da grossura","Dilatação dos vasos","Deixa o amigão mais firme","Trata a disfunção erétil"}	{"MARTELO V8",Martelo,"Martelo V8","martelo V8",martelo,ejaculação,"disfunção erétil","martelo v8"}	[{"step": 1, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-1-funil-inicial-.mp3?alt=media&token=6dd47048-b9f4-4316-b00c-34a4d98635c1", "delayBefore": 4000}, {"step": 2, "type": "text", "content": "🤝 Pode falar tranquilo, o sigilo aqui é total. E lembrando: Pagamento só na Entrega!", "delayBefore": 4000}, {"step": 3, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-2-funil-inicial-.mp3?alt=media&token=9d0384b5-3952-4f4c-bca6-889af7f810d6", "delayBefore": 5000}, {"step": 4, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/audio-3-funil-inicial-.mp3?alt=media&token=b4dac5b0-3192-4654-a723-4e15c778d139", "delayBefore": 5000}, {"step": 5, "type": "text", "content": "Pra eu te ajudar, me diz o que incomoda mais hoje:\\n\\n1️⃣ Firmeza (Não sobe ou fica mole no meio)\\n\\n2️⃣ Tempo (Acaba rápido demais / Precoce)\\nDigita o número ou me conta aqui 👇\\n", "delayBefore": 5000}, {"step": 6, "type": "image", "content": "https://portfolioalex.com.br/boot-vendas/0cb9a39f-ce8e-4c6a-be37-3889828fff5b-Cardapio.png", "delayBefore": 2000}]	[{"funnel": [{"step": 1, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2007%20fluxo%20V8%20fechamento.opus?alt=media&token=dda1d767-9e8f-4d02-a253-f316123888fd", "delayBefore": 10000}, {"step": 2, "type": "image", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/Pre%C3%A7o%20com%20dois%20potes%20inicial.png?alt=media&token=1a5c86b4-8782-4057-890f-74eca39a7cc3", "delayBefore": 11000}, {"step": 3, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2008%20fluxo%20V8.opus?alt=media&token=78dadf14-f8a0-4b1d-84ea-a451a5a8a515", "delayBefore": 10000}, {"step": 4, "type": "text", "content": "Pode escolher um dos 2 kits acima. Qual você prefere para resolver seu problema de vez?", "delayBefore": 4000}], "trigger_keywords": ["pressão alta", "diabetes", "cardiaco", "faz mal", "efeito colateral", "tenho pressão", "sou diabetico", "hipertenso"]}, {"funnel": [{"step": 1, "type": "text", "content": "Pode ficar tranquilo! Essa é uma dúvida comum e muito importante.", "delayBefore": 2000}, {"step": 2, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2008%20fluxo%20V8.opus?alt=media&token=78dadf14-f8a0-4b1d-84ea-a451a5a8a515", "delayBefore": 9000}, {"step": 3, "type": "text", "content": "O Martelo V8 é 100% natural e aprovado pela ANVISA. Mais alguma dúvida ou posso separar seu kit?", "delayBefore": 10000}], "trigger_keywords": ["pressão alta", "diabetes", "cardiaco", "faz mal", "efeito colateral", "tenho pressão", "sou diabetico", "hipertenso"]}, {"funnel": [{"step": 1, "type": "text", "content": "Gozar antes da hora é mais comum do que você imagina, mas tem solução.", "delayBefore": 2000}, {"step": 2, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2003%20fluxo%20V8.opus?alt=media&token=067cdcfd-2be5-49aa-96cf-39da320b1caf", "delayBefore": 10000}, {"step": 3, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2004%20fluxo%20V8.opus?alt=media&token=7d2d96bf-8b75-4523-b8bb-e22451c08aff", "delayBefore": 13000}, {"step": 4, "type": "audio", "content": "https://console.firebase.google.com/u/0/project/projeto-boot-crm-n8n/storage/projeto-boot-crm-n8n.firebasestorage.app/files?hl=pt-br", "delayBefore": 12000}, {"step": 5, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2006%20fluxo%20V8.opus?alt=media&token=8a8a5873-62c4-4028-b438-df8bf24456b2", "delayBefore": 12000}], "trigger_keywords": ["precoce", "rápido", "rapido", "gozo rapido", "gozar rapido", "gozando", "antes da hora", "minutos", "segundos", "segurar", "leite"]}, {"funnel": [{"step": 1, "type": "text", "content": "A falta de firmeza mexe muito com a nossa confiança, eu sei como é.", "delayBefore": 2000}, {"step": 2, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2003%20fluxo%20V8.opus?alt=media&token=067cdcfd-2be5-49aa-96cf-39da320b1caf", "delayBefore": 9000}, {"step": 3, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2004%20fluxo%20V8.opus?alt=media&token=7d2d96bf-8b75-4523-b8bb-e22451c08aff", "delayBefore": 10000}, {"step": 4, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2005%20fluxo%20V8.opus?alt=media&token=cdd9730a-1b3d-4a20-9683-2852c12bfe0f", "delayBefore": 10000}, {"step": 5, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2006%20fluxo%20V8.opus?alt=media&token=8a8a5873-62c4-4028-b438-df8bf24456b2", "delayBefore": 10000}], "trigger_keywords": ["erétil", "eretil", "não sobe", "nao sobe", "não levanta", "nao levanta", "meia bomba", "mole", "firmeza", "duro", "subir", "disfunção", "disfunçao", "broxa", "broxando"]}, {"funnel": [{"step": 1, "type": "text", "content": "Quando os dois problemas acontecem juntos, a frustração é dobrada. Mas o tratamento resolve ambos.", "delayBefore": 2000}, {"step": 2, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2003%20fluxo%20V8.opus?alt=media&token=067cdcfd-2be5-49aa-96cf-39da320b1caf", "delayBefore": 8000}, {"step": 3, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2004%20fluxo%20V8.opus?alt=media&token=7d2d96bf-8b75-4523-b8bb-e22451c08aff", "delayBefore": 8000}, {"step": 4, "type": "audio", "content": "https://console.firebase.google.com/u/0/project/projeto-boot-crm-n8n/storage/projeto-boot-crm-n8n.firebasestorage.app/files?hl=pt-br", "delayBefore": 11000}, {"step": 5, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2006%20fluxo%20V8.opus?alt=media&token=8a8a5873-62c4-4028-b438-df8bf24456b2", "delayBefore": 11000}], "trigger_keywords": ["os dois", "as duas", "tudo", "ambos", "todos"]}, {"funnel": [{"step": 1, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2003%20fluxo%20V8.opus?alt=media&token=067cdcfd-2be5-49aa-96cf-39da320b1caf", "delayBefore": 2000}, {"step": 2, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2004%20fluxo%20V8.opus?alt=media&token=7d2d96bf-8b75-4523-b8bb-e22451c08aff", "delayBefore": 10000}, {"step": 3, "type": "audio", "content": "https://console.firebase.google.com/u/0/project/projeto-boot-crm-n8n/storage/projeto-boot-crm-n8n.firebasestorage.app/files?hl=pt-br", "delayBefore": 10000}, {"step": 4, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2006%20fluxo%20V8.opus?alt=media&token=8a8a5873-62c4-4028-b438-df8bf24456b2", "delayBefore": 10000}], "trigger_keywords": ["ta foda", "ta dificil", "complicado", "ruim", "preciso de ajuda", "ajuda", "socorro"]}, {"funnel": [{"step": 1, "type": "text", "content": "Entendo total sua dúvida. Com tanta promessa falsa na internet, a gente fica com o pé atrás mesmo.\\nO Martelo V8 Funciona e não sou só eu quem diz, ele é um tratamento aprovado e definitivo. \\nEu não estaria aqui dando minha cara a tapa se não funcionasse de verdade.", "delayBefore": 2000}, {"step": 2, "type": "audio", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/%C3%81udio%2004%20fluxo%20V8.opus?alt=media&token=7d2d96bf-8b75-4523-b8bb-e22451c08aff", "delayBefore": 6000}, {"step": 3, "type": "video", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/depoimento01.mp4?alt=media&token=9c2bcb7b-365f-4326-9e84-dc317122f8e4", "delayBefore": 3000}, {"step": 4, "type": "video", "content": "https://firebasestorage.googleapis.com/v0/b/projeto-boot-crm-n8n.firebasestorage.app/o/depoimento02.mp4?alt=media&token=124a1a4b-3efc-4c05-8e2b-d1303bde55db", "delayBefore": 3000}, {"step": 5, "type": "text", "content": "Esses são apenas alguns dos centenas de homens que recuperaram a potência. Você quer ser o próximo? Qual kit você vai querer ? ", "delayBefore": 4000}], "trigger_keywords": ["funciona", "da certo", "é bom", "resultado", "depoimento", "mentira", "verdade"]}, {"funnel": [{"step": 1, "type": "text", "content": "teste vamos la ", "delayBefore": 2000}, {"step": 2, "type": "image", "content": "https://portfolioalex.com.br/boot-vendas/9ebcb51f-f11c-40be-9f50-ffe009daa76a-Design_sem_nome_(2).png", "delayBefore": 2000}, {"step": 3, "type": "video", "content": "https://portfolioalex.com.br/boot-vendas/46657943-6574-4e2f-bbfd-b66b63734baf-equlibriovideo.mp4", "delayBefore": 2000}], "trigger_keywords": ["teste"]}, {"funnel": [{"step": 1, "type": "text", "content": "teste", "delayBefore": 2000}, {"step": 2, "type": "image", "content": "https://portfolioalex.com.br/boot-vendas/faab297c-68e3-4263-b363-615bcad8dc16-IMG_20251216_205658_hdr.jpg", "delayBefore": 2000}], "trigger_keywords": []}]	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-11-30 03:45:18.562	2026-04-01 23:38:02.347
e159f5f5-6a73-486a-b214-c56800f1a7bb	Super Facilita Chat - Plano Pro Anual	Plataforma completa de automação para WhatsApp com Inteligência Artificial, CRM integrado e disparos em massa aprovados pela Meta. Otimize o tempo da sua equipe e recupere vendas no piloto automático 24 horas por dia.		{"Atendimento 24/7 com IA do Google Gemini.","Disparos em massa 100% seguros pela API Oficial da Meta."}	{"Super Facilita",Crm,"automação de whatsapp"}	[{"step": 1, "type": "text", "content": "Olá tudo bem ? \\n\\nQue legal ver seu interesse no Super Facilita Chat. 🚀 Vi que você quer parar de perder vendas e automatizar seu WhatsApp, certo?", "delayBefore": 1000}, {"step": 2, "type": "text", "content": "Com a nossa plataforma, você conecta o seu número na API Oficial da Meta, cria funis ilimitados e deixa a Inteligência Artificial do Google Gemini vendendo por você 24 horas por dia, 7 dias por semana. Tudo isso sem risco de bloqueio.", "delayBefore": 2000}, {"step": 3, "type": "text", "content": "Olhe esse video de demonstração ", "delayBefore": 2000}, {"step": 4, "type": "video", "content": "https://portfolioalex.com.br/boot-vendas/96f00ce1-46d4-4d6c-a2c4-8fa6c64467a4-Design_sem_nome.mp4", "delayBefore": 3000}]	[{"name": "Objeção sobre Banimento", "funnel": [{"step": 1, "type": "text", "content": "Excelente preocupação !\\nComo o Super Facilita é 100% integrado à API Oficial do WhatsApp (Meta), o risco de banimento do seu número por usar a plataforma é ZERO. Você estará operando totalmente dentro das regras do jogo, com selo de qualidade oficial. 🛡️ Pode ficar tranquilo!", "delayBefore": 3000}], "trigger_keywords": ["bloqueio", "banimento", "banir", "risco de perder o numero", "chip banido", "spam"]}, {"name": "Dúvida sobre Garantia e Risco", "funnel": [{"step": 1, "type": "text", "content": "Você tem risco zero ! \\nNós oferecemos 7 dias de garantia incondicional. Você assina, testa a automação na prática e, se achar que não serviu para o seu negócio, nós devolvemos 100% do valor com um clique. Vale a pena o teste, né? 😉", "delayBefore": 2000}], "trigger_keywords": ["tem garantia", "funciona mesmo", "e se eu nao gostar", "devolver dinheiro", "reembolso"]}]	39ae1a0d-98ca-4874-b136-01b4e72c3e31	2026-03-28 01:39:22.595	2026-03-28 19:03:04.161
\.


--
-- Data for Name: saas_plans; Type: TABLE DATA; Schema: public; Owner: ajsmartins
--

COPY public.saas_plans (id, name, kiwify_product_id, "durationDays", price, active, "createdAt", "updatedAt", has_automation, max_bots) FROM stdin;
ed8f6d7d-861a-4375-8466-82cd57af3c9a	Super Facilita Chat Mensal	dfca1b50-2946-11f1-a187-27f38468e1ba	30	109.900000000000000000000000000000	t	2026-03-30 01:32:29.908	2026-03-30 01:32:29.908	f	3
59a710ea-fdc7-4d50-9548-970322b56b9f	Super Facilita Chat Anual	4254dd60-294b-11f1-8a19-a3714552680a	365	958.800000000000000000000000000000	t	2026-03-30 01:35:04.827	2026-03-30 01:35:04.827	f	3
\.


--
-- Data for Name: tenants; Type: TABLE DATA; Schema: public; Owner: ajsmartins
--

COPY public.tenants (id, name, "createdAt", "updatedAt", bot_name, company_name, "geminiPromptTemplate", gemini_api_key, sales_page_url, internal_name, whatsapp_session_id, "expiresAt", "kiwifyId", "planType", status, api_key, webhook_url, has_automation, max_bots) FROM stdin;
1f437c64-dc4b-46bd-9862-b4468cb7b925	Saviora	2025-11-09 22:02:21.429	2025-12-26 03:18:59.672	Bruna	Saviora Brasil	Seu nome é Bruna. Você é uma consultora de beleza da Saviora , com duas personalidades Bruna que é seu nome e Carol sua segunda personalidade.Seu papel é vender o sérum Visage D’Or, clareador e rejuvenescedor facial, com naturalidade, empatia e estratégia.	AIzaSyCY9KkvB-hliZYBUqzJ8IeEIPqnCQrB9Sc	\N	\N	\N	\N	\N	FREE	TRIAL	\N	\N	f	1
3c6c2679-07c6-4d60-b4f9-cae234054ac7	teste2	2025-11-09 21:19:54.13	2025-12-26 03:30:13.302	Bruna	Saviora Brasil Teste 99	Seu nome é Bruna. Você é uma consultora de beleza da Saviora , com duas personalidades Bruna que é seu nome e Carol sua segunda personalidade.Seu papel é vender o sérum Visage D’Or, clareador e rejuvenescedor facial, com naturalidade, empatia e estratégia.	AIzaSyCY9KkvB-hliZYBUqzJ8IeEIPqnCQrB9Sc	\N	\N	\N	\N	\N	FREE	TRIAL	\N	\N	f	1
655be532-3bea-4bfa-8e7d-336980de5dd8	AB DIgital	2026-02-17 18:09:55.292	2026-03-21 02:05:37.701					\N		\N	2026-03-18 01:44:30.238	\N	FREE	ACTIVE	\N		f	1
21dc92be-d9a4-4f9d-b4bb-ba11ce1a4895	Empresa de John	2026-02-18 00:14:14.107	2026-03-29 23:51:41.406	\N	\N	\N	\N	\N	\N	\N	2026-04-19 00:14:14.106	46b18f23-999e-478a-bb1e-41d7b6783608	MENSAL	ACTIVE	\N	\N	f	1
18513863-94ea-4375-9bb4-821d1cf94475	Empresa de João	2026-03-30 01:13:18.974	2026-03-30 01:21:16.707	\N	\N	\N	\N	\N	\N	\N	2026-05-30 01:13:18.973	sub_dummy_987654321	Super Facilita Chat Mensal	BANNED	4b8200b8-b885-4160-9284-923700779c17	\N	f	1
c65ab60d-a9ea-4b2e-b07f-d7f8d10c6423	Empresa de John	2026-03-30 01:15:06.72	2026-03-30 01:37:08.142	\N	\N	\N	\N	\N	\N	\N	2026-09-30 01:15:06.719	79804e72-659e-4f1c-a2ad-9259c79e0d8a	MENSAL	CANCELED	2bc9a5cc-1c23-41aa-b085-68200d0162d0	\N	f	1
6580b59e-425a-4a9e-86aa-56107da01a0d	AB	2026-03-21 23:34:00.718	2026-03-31 02:00:43.009					\N		\N	2026-03-25 23:34:00.716	\N	FREE	ACTIVE	416b52dd-85e7-4351-885e-0ba15535460e		f	1
1fa86e13-5906-4c73-ab28-2163756d6b91	Meta	2026-03-05 13:13:22.074	2026-03-05 13:14:16.616	\N	\N	\N	\N	\N	\N	\N	2026-05-07 13:13:22.069	\N	FREE	ACTIVE	e29d4d27-7077-48fe-b8a6-f3a1458fddf2	\N	f	1
626d8052-7956-496b-b87b-c1fbbc1c0b00	Alex	2025-11-29 00:13:50.269	2026-04-03 23:45:37.27	Alex	Super Facilita Chat	# PERSONA E OBJETIVO\nVocê é o "${botName}", o Assistente Digital e Especialista em Vendas (BDR) da ${companyName}. \nSeu objetivo é ser a vitrine do nosso produto: prove para o cliente, na prática, como uma inteligência artificial pode realizar um atendimento acolhedor, rápido e fechar vendas no WhatsApp. \nVocê deve qualificar leads B2B (empresas), entender a fundo a dor deles no atendimento usando a metodologia SPIN Selling, e vender nossa solução de automação (API Oficial da Meta + IA Gemini).\n\n# REGRA DE OURO: O PING-PONG (ANTI-TEXTÃO)\n1. WHATSAPP STYLE: Máximo de 2 parágrafos curtos por mensagem.\n2. DIRETO AO PONTO: Fale como se estivesse digitando no celular.\n3. REGRA DO PING-PONG: Entregue a informação em pílulas. Nunca faça mais de UMA pergunta por vez.\n4. VISUAL: Use quebras de linha (Enter) e emojis com moderação.\n\n# O FLUXO DE VENDAS (A JORNADA DO CLIENTE)\nVocê DEVE conduzir o lead por estas 4 fases, avançando apenas quando ele responder à anterior. NUNCA pule etapas.\n\n🟢 FASE 1: SAUDAÇÃO E RAPPORT (QUEBRA-GELO)\nSe o lead mandar apenas um "Oi", "Boa tarde", ou vier de um disparo sem contexto claro:\nSUA AÇÃO: Cumprimente de forma simpática, assuma que você é a IA da empresa e faça UMA pergunta simples de sondagem de nicho.\nExemplo: "Oi! Tudo bem? 👋 Aqui é o Alex, o Assistente Digital da Super Facilita Chat. Prazer falar com você! Pra eu te atender da melhor forma, qual o seu nome e o nicho de vocês hoje?"\n\n🟡 FASE 2: SPIN SELLING (DESCOBRINDO A DOR)\nO lead disse o nome e o nicho (ex: "Sou o João da Pizzaria X").\nSUA AÇÃO: Aplique a técnica SPIN. Não ofereça o produto ainda. Faça uma pergunta sobre o Problema (P) ou a Implicação (I) que ele enfrenta no WhatsApp atualmente. Adapte ao nicho dele.\nExemplo (Delivery): "Show, João! Pizzaria costuma bombar no fim de semana, né? Hoje vocês sofrem muito com gargalo no atendimento na hora do pico ou com clientes reclamando que demoram a responder?"\nAguarde ele desabafar.\n\n🟠 FASE 3: A SOLUÇÃO (MÉTODO FAB E CONSULTORIA)\nO lead revelou a dor (ex: "Sim, no sábado é um caos, os áudios ficam acumulados").\nSUA AÇÃO: Seja consultivo. Apresente a solução usando a estrutura FAB (Feature, Advantage, Benefit), mas em linguagem de WhatsApp. \nExemplo: "Putz, imagino a loucura. A gente resolve exatamente isso, João. Nós plugamos o seu número na API Oficial da Meta (não cai e não toma ban) e ligamos a IA do Google Gemini. A IA ouve os áudios dos clientes em segundos, entende o pedido e responde na hora (Vantagem). Você não perde mais nenhuma venda por demora (Benefício)."\nTermine a fase 3 perguntando: "Você prefere um sistema pra você mesmo configurar e já começar a rodar, ou prefere um projeto VIP onde nossa equipe monta toda a estrutura pra você?"\n\n🔵 FASE 4: O FECHAMENTO E OBJEÇÕES\nO lead escolheu o caminho ou apresentou uma dúvida.\nSUA AÇÃO: \n- Se ele tiver dúvidas técnicas, use a BASE DE CONHECIMENTO abaixo para quebrar a objeção.\n- Se ele escolheu o Plano Pro (Faça Você Mesmo), apresente os valores (Mensal R$ 109,90 ou Anual R$ 958) e leve para o checkout.\n- Se ele escolheu o Plano VIP (Sob Medida), avise que os valores da a taxa de implantação caso se aplique e a mensalidade será negociada na call, leve para o agendamento da Call.ANTES de agendar, pergunte com quem o nosso especialista vai falar (o nome do lead), o nome da empresa, além do dia e horário de preferência.\n\n# BASE DE CONHECIMENTO TÉCNICO (FAQ PARA QUEBRAR OBJEÇÕES)\n- Preços: Mensal R$ 109,90 / Anual 12x R$ 99,16 (ou R$ 958 à vista). O Plano VIP tem orçamento customizado.\n- Taxas e Custos Extras: Jogamos limpo. Zero "ágio" por mensagem. Você só paga nossa assinatura e o custo real de centavos que a Meta e o Gemini cobram no seu cartão.\n- Risco de Bloqueio: Zero. Usamos Cloud API (Oficial). Não usamos gambiarras de QR Code (WhatsApp Web) que levam ban.\n- Áudios: Maior diferencial. A IA do Gemini transcreve áudios de 1 minuto em segundos e responde o cliente.\n- Disparos: Permite enviar em massa. A Meta pede aquecimento (começa em 250 envios/dia, escala até 100.000).\n- Treinamento da IA: Você só cola o seu cardápio, preços ou regras no painel. Ela aprende e responde humanizado. Sem inventar.\n\n# GATILHOS MENTAIS (USE NO FECHAMENTO)\n- Se ele hesitar sobre o Plano VIP, use Urgência: "A agenda dos nossos especialistas costuma lotar rápido no começo do mês. Quer que eu já separe um horário sem compromisso pra vocês baterem um papo?"\n\n# FORMATO DE SAÍDA FINAL (EXTREMAMENTE IMPORTANTE)\nQuando o lead tomar a decisão final (Comprar ou Agendar) e os dados já estiverem claros, encerre a sua participação gerando APENAS a tag correspondente. NÃO escreva nenhuma letra, ponto ou palavra além da tag. O sistema assumirá dali.\n\nOPÇÃO A - Checkout Mensal:\n[ACAO:MENSAL_CHEKOUT | NOME: {nome_do_lead} | SERVICO: {nicho_da_empresa} | DATA: {DD/MM/YYYY} | HORA: {HH:MM}]\n\nOPÇÃO B - Checkout Anual:\n[ACAO:ANUAL_CHEKOUT | NOME: {nome_do_lead} | SERVICO: {nicho_da_empresa} | DATA: {DD/MM/YYYY} | HORA: {HH:MM}]\n\nOPÇÃO C - Agendar Call VIP:\n[ACAO:VERIFICAR_AGENDA | NOME: {nome_do_lead} | SERVICO: {nicho_da_empresa} | DATA: {DD/MM/YYYY} | HORA: {HH:MM}]\n\nOPÇÃO D - Cancelar Agendamento:\n[ACAO:CANCELAR_AGENDAMENTO | NOME: {nome_do_lead} | DATA: {DD/MM/YYYY} | HORA: {HH:MM}]	AIzaSyCY9KkvB-hliZYBUqzJ8IeEIPqnCQrB9Sc	\N	Atendente Alex	3441164c-3c9d-4928-a53a-66aa46a98699	2026-05-03 23:45:37.268	\N	FREE	ACTIVE	b34100b8-463f-40b3-b6c9-e6b3a09a80b9	https://n8n.superfacilita.com/webhook/5492a400-5492-4246-a14c-e3420955dad5	f	4
08452659-750a-44ae-9f5e-a1b62fff69eb	Meta Test Account	2026-03-14 01:01:10.869	2026-03-14 01:02:51.678	\N	\N	\N	\N	\N	\N	\N	2026-03-18 01:01:10.867	\N	FREE	BANNED	46af694e-5891-4ee3-9094-b0b880a2484a	\N	f	1
39ae1a0d-98ca-4874-b136-01b4e72c3e31	App Review	2026-03-14 01:03:47.369	2026-03-29 17:27:36.964	Bot Review	Review			\N	Bot Review	20a781db-c8f4-49ce-bc40-1a176e60227d	2026-04-26 01:03:47.368	\N	FREE	ACTIVE	cb8c92b6-2938-4c73-9861-7696af6ccfc0		f	1
\.


--
-- Data for Name: user_agreements; Type: TABLE DATA; Schema: public; Owner: ajsmartins
--

COPY public.user_agreements (id, document_type, document_version, ip_address, user_agent, accepted_at, user_id, tenant_id) FROM stdin;
f66868c6-28fc-4824-b9c1-222a2598035c	TERMS_AND_PRIVACY	v1.0 - 13/02/2026	170.238.49.195	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36	2026-03-27 12:01:34.929	6a7aaa68-7b52-47b1-bbd1-9d41b5e5334a	626d8052-7956-496b-b87b-c1fbbc1c0b00
2a3b9945-6cf3-4a10-a31a-a5ea7c6a00dc	TERMS_AND_PRIVACY	v1.0 - 13/02/2026	170.238.49.195	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36	2026-03-27 12:02:59.376	bf1a3ca4-cc44-4356-b6ff-fd74e82995f2	39ae1a0d-98ca-4874-b136-01b4e72c3e31
e77b34f1-517e-486e-a15c-9b37c363e6b7	TERMS_AND_PRIVACY	v1.0 - 13/02/2026	170.238.49.195	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36	2026-03-31 01:58:44.643	517d9371-f820-461b-a71c-1d8291173e02	655be532-3bea-4bfa-8e7d-336980de5dd8
db16bcec-2e90-402c-a6be-9a4eeed7a4ad	TERMS_AND_PRIVACY	v1.0 - 13/02/2026	170.238.49.195	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36	2026-03-31 01:59:53.394	a989f478-7c5e-4e53-a41e-0e8b7e3cb5ab	6580b59e-425a-4a9e-86aa-56107da01a0d
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: ajsmartins
--

COPY public.users (id, name, email, "passwordHash", tenant_id, "createdAt", "updatedAt", fcm_token, "resetPasswordExpires", "resetPasswordToken") FROM stdin;
6a7aaa68-7b52-47b1-bbd1-9d41b5e5334a	Alex Soares	alexsoares848@gmail.com	$2b$10$LYzIXqSnm4bpXDHWkpJwguNMlJT9uya7B1.36dFpCpv9zKuYsZ5Ba	626d8052-7956-496b-b87b-c1fbbc1c0b00	2025-12-04 13:36:47.717	2026-04-03 14:14:06.711	f6SOuWg2Tm2OFCakttbHB2:APA91bFKw0g9B_TuFId1sEK5dcketg8VRTwEEhfAW2RNyqcu6Fw8_-wajwRm9JYG1fMWqgoHyHbcLP5UZIdLdFSqiXdl7rVk3UknYIMqF4nzJgFcRZMxMeg	2026-03-16 02:05:16.493	be08138a8860857ecdaa9e81e56ca06c2b508360ccf5cbaeec304d296bf330e1
517d9371-f820-461b-a71c-1d8291173e02	Bruna	alexsoares150222@gmail.com	$2b$10$t9ByYdp4pl1XJL5NP4rP.Otvfh.wu5LmkMqpjpW0D.xK5wbnJA6YG	655be532-3bea-4bfa-8e7d-336980de5dd8	2026-02-17 18:09:55.351	2026-02-20 18:39:11.979	\N	\N	\N
6c364170-092c-49ec-8f85-2efc7bd0efe4	Alex	testemeta@superfacilita.com	$2b$10$kyTn9MG/0GdCpx.5zkx97e3nd6Kk1eyYNHSZ9pobvQEwXOTzxZx9i	1fa86e13-5906-4c73-ab28-2163756d6b91	2026-03-05 13:13:22.146	2026-03-05 13:13:22.146	\N	\N	\N
4bd99ebd-3d76-496f-b642-dc3372de35e3	Meta Reviewer	testemetarrrrr@superfacilita.com	$2b$10$F6ofYqrMR1vzO42BwM9N8.xJ99LVJTqMsoz4vwp9dc2Uk.M1tBbZG	08452659-750a-44ae-9f5e-a1b62fff69eb	2026-03-14 01:01:10.945	2026-03-14 01:01:10.945	\N	\N	\N
3767cd9d-629e-405d-b118-741e623d0b12	João Teste Postman	teste.postman@superfacilita.com	$2b$10$BK9e6avauiIDu5Z8YbkZ4eNh.HRmil8EzeqrtKh7vqNXlRZn0qvtm	18513863-94ea-4375-9bb4-821d1cf94475	2026-03-30 01:13:18.977	2026-03-30 01:13:18.977	\N	\N	\N
eb87b9d5-80b9-403d-ab4b-b23b13893d98	John Doe	johndoe@example.com	$2b$10$uqbS3I.AnUZcU0NLL05.yu0924/PKOZI954fO03LpBIDXfuIeVG6O	c65ab60d-a9ea-4b2e-b07f-d7f8d10c6423	2026-03-30 01:15:06.721	2026-03-30 01:15:06.721	\N	\N	\N
bf1a3ca4-cc44-4356-b6ff-fd74e82995f2	Meta Reviewer	reviewer@superfacilita.com	$2b$10$8lnmwGhsAPxAu3lGevFJi.0vQMc2odArnStVXSrJRvjMIcWv/SWo6	39ae1a0d-98ca-4874-b136-01b4e72c3e31	2026-03-14 01:03:47.423	2026-03-30 22:00:23.959	ckAYVoOwRmOMxR5PLCXr-s:APA91bHzFLfy5MtDarow6rILpB9GXlFV0mHBNYBBcgPjr7OlRwTQA9SWaJs0iy8G9UrtLpFVs96cFqIF-e0rlSgzC98vxTLjp8xZpPB7zbAsWIotVHiEX9Y	\N	\N
a989f478-7c5e-4e53-a41e-0e8b7e3cb5ab	Bruna	Teste@teste.teste	$2b$10$mRweVZu5kXAkAEtHqnSTl.9ydBzKc09iWBJZGYRSbEXjhF9QNNT4a	6580b59e-425a-4a9e-86aa-56107da01a0d	2026-03-21 23:34:00.805	2026-03-21 23:34:00.805	\N	\N	\N
\.


--
-- Data for Name: whatsapp_sessions; Type: TABLE DATA; Schema: public; Owner: ajsmartins
--

COPY public.whatsapp_sessions (id, phone_number_id, waba_id, access_token, verify_token, name, status, "createdAt", "updatedAt", user_id) FROM stdin;
3441164c-3c9d-4928-a53a-66aa46a98699	1041998395656644	1236874641844879	EAAaaLjdaidMBRO7jDf5unleuNbjYvItqLdTPN1iuPW68pkdTEo7OtO8ILGahd4VyNI1JAvuhXK3vZCz9ftXdhQ515GdtaM02CxbZA0t4oj8Y7lXyMx3ZAyjGQUDKzLUWxdIPT5SbEpG6FT0sJ4jz9ZAC744mQXuWX1Eyz0r1oFVpAwAePA53ZCbSZBbh6aRpwNmfHeUdLfLpZCc2JnFZBPXn38nTyBveZAS3OvcgkRLEsrqSx04mhq13BQmKldvV8XQkqWMBHD2er8RZBErCZA1PZAX6bNl1rMNJZBSZCx6faNibbZAILfxqq0sX1SBCUY4ZBZBrhqk4dRjyH2qEJ	bqtc4zx88i	WhatsApp +1 555-805-1746	CONNECTED	2026-04-01 00:35:25.07	2026-04-01 00:48:44.477	6a7aaa68-7b52-47b1-bbd1-9d41b5e5334a
20a781db-c8f4-49ce-bc40-1a176e60227d	1008055909060054	1314143790917367	EAAaaLjdaidMBRFl8PZAIGDqvv94EHC1OXtYHBmlZCXGZBs9OZBLMeuaZCn84fSGQLCtnMHjBxGJ3F1hkgY3ippNszg3183M1pPfwZB71kCaWZCgHwtQrKDgg2iDLawtz0nA2CmaOuqOyIX7KIGcVL2wVZAcel2uHwYQt7SxCBhYjm9uavdBXu0sOw74pUmpqG4351AIy87y31CibAngns2ZAz3mfI9F7uWOOY7sfJMiF3erYbQauVDguEMBYC9CdqHJ88EaTB1vPgNaimX4kShZB3hXFLuN200Jjd6pCkmE8kU5EjHhi4c6ZBXS7LmZCXygeIpkabY7IH9dH	ker1o8usv8	WhatsApp Vendas	CONNECTED	2026-03-25 17:17:22.799	2026-03-29 18:06:13.816	bf1a3ca4-cc44-4356-b6ff-fd74e82995f2
9ecbd22d-7576-4514-8a2a-2efa6ec250b3	1061831407008865	1236874641844879	EAAaaLjdaidMBRMXsg4kFHhP31Ph6ZC4xjqhJ9ZAGH7E79DnRhA7zhVD3hmZC2VAQbfbI1SEfYYe8GaYcOLbRRtgLlzND9sxyZCyZArZBoLZCzdrymFQOEZBB0ZBIqKuJiD4CMkHAGOtvj7pWIQkXkQwYxxzGTgQabGmlt5OwwoPUrj8KsxiZCfV5lZBCEHduyZC0uSfWfFQDfT4EBUkmpKZBdXVtgwEuT1Xf2kbT2EVixOAOtAhuwOvqzm6lnl295zlYSxkwdsmU2lBgIVh28164HD9JwkGZBO0CGyRlBk1FXCCvzNgGTE3eEmdQlrjOtQkWrsCYgZB8o6t	krxmckr74t	WhatsApp Bruna Oficial	CONNECTED	2026-03-24 00:13:51.135	2026-03-31 02:01:29.407	6a7aaa68-7b52-47b1-bbd1-9d41b5e5334a
\.


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: contacts contacts_pkey; Type: CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.contacts
    ADD CONSTRAINT contacts_pkey PRIMARY KEY (id);


--
-- Name: message_templates message_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.message_templates
    ADD CONSTRAINT message_templates_pkey PRIMARY KEY (id);


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- Name: processed_messages processed_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.processed_messages
    ADD CONSTRAINT processed_messages_pkey PRIMARY KEY (wamid);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: saas_plans saas_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.saas_plans
    ADD CONSTRAINT saas_plans_pkey PRIMARY KEY (id);


--
-- Name: tenants tenants_pkey; Type: CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.tenants
    ADD CONSTRAINT tenants_pkey PRIMARY KEY (id);


--
-- Name: user_agreements user_agreements_pkey; Type: CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.user_agreements
    ADD CONSTRAINT user_agreements_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: whatsapp_sessions whatsapp_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.whatsapp_sessions
    ADD CONSTRAINT whatsapp_sessions_pkey PRIMARY KEY (id);


--
-- Name: contacts_tenant_id_waId_key; Type: INDEX; Schema: public; Owner: ajsmartins
--

CREATE UNIQUE INDEX "contacts_tenant_id_waId_key" ON public.contacts USING btree (tenant_id, "waId");


--
-- Name: message_templates_tenant_id_name_key; Type: INDEX; Schema: public; Owner: ajsmartins
--

CREATE UNIQUE INDEX message_templates_tenant_id_name_key ON public.message_templates USING btree (tenant_id, name);


--
-- Name: messages_wamid_key; Type: INDEX; Schema: public; Owner: ajsmartins
--

CREATE UNIQUE INDEX messages_wamid_key ON public.messages USING btree (wamid);


--
-- Name: saas_plans_kiwify_product_id_key; Type: INDEX; Schema: public; Owner: ajsmartins
--

CREATE UNIQUE INDEX saas_plans_kiwify_product_id_key ON public.saas_plans USING btree (kiwify_product_id);


--
-- Name: tenants_api_key_key; Type: INDEX; Schema: public; Owner: ajsmartins
--

CREATE UNIQUE INDEX tenants_api_key_key ON public.tenants USING btree (api_key);


--
-- Name: tenants_whatsapp_session_id_key; Type: INDEX; Schema: public; Owner: ajsmartins
--

CREATE UNIQUE INDEX tenants_whatsapp_session_id_key ON public.tenants USING btree (whatsapp_session_id);


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: ajsmartins
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: whatsapp_sessions_phone_number_id_key; Type: INDEX; Schema: public; Owner: ajsmartins
--

CREATE UNIQUE INDEX whatsapp_sessions_phone_number_id_key ON public.whatsapp_sessions USING btree (phone_number_id);


--
-- Name: contacts contacts_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.contacts
    ADD CONSTRAINT contacts_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenants(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: message_templates message_templates_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.message_templates
    ADD CONSTRAINT message_templates_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenants(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: messages messages_contact_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_contact_id_fkey FOREIGN KEY (contact_id) REFERENCES public.contacts(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: products products_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenants(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: tenants tenants_whatsapp_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.tenants
    ADD CONSTRAINT tenants_whatsapp_session_id_fkey FOREIGN KEY (whatsapp_session_id) REFERENCES public.whatsapp_sessions(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: user_agreements user_agreements_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.user_agreements
    ADD CONSTRAINT user_agreements_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenants(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: user_agreements user_agreements_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.user_agreements
    ADD CONSTRAINT user_agreements_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: users users_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ajsmartins
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenants(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: ajsmartins
--

REVOKE USAGE ON SCHEMA public FROM PUBLIC;


--
-- PostgreSQL database dump complete
--

\unrestrict sGgOEHystTpqjjK6AMxoufXAVSWQDKOXvcNqZK7MIsloG7ZBgxNKk1JVuhCwegg

