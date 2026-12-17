PRAGMA foreign_keys=ON;
BEGIN;
CREATE TABLE roles (
 id TEXT PRIMARY KEY NOT NULL,
 label TEXT NOT NULL UNIQUE,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER roles_timestamp AFTER UPDATE ON roles FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE roles SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE profiles (
 id TEXT PRIMARY KEY NOT NULL,
 email TEXT UNIQUE NOT NULL, password TEXT, totp TEXT, last_step INTEGER DEFAULT 0, active INTEGER DEFAULT 1 CHECK(active IN(0,1)), cv INTEGER DEFAULT 0, export_ok INTEGER DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER profiles_timestamp AFTER UPDATE ON profiles FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE profiles SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE user_roles (
 id TEXT PRIMARY KEY NOT NULL,
 profile_id TEXT UNIQUE NOT NULL REFERENCES profiles(id), role_id TEXT NOT NULL REFERENCES roles(id),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER user_roles_timestamp AFTER UPDATE ON user_roles FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE user_roles SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE sessions (
 id TEXT PRIMARY KEY NOT NULL,
 profile_id TEXT NOT NULL REFERENCES profiles(id), expires INTEGER NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER sessions_timestamp AFTER UPDATE ON sessions FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE sessions SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE invitations (
 id TEXT PRIMARY KEY NOT NULL,
 profile_id TEXT NOT NULL REFERENCES profiles(id), expires INTEGER NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER invitations_timestamp AFTER UPDATE ON invitations FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE invitations SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE candidates (
 id TEXT PRIMARY KEY NOT NULL,
 profile_id TEXT UNIQUE REFERENCES profiles(id), first TEXT, last TEXT, email TEXT NOT NULL UNIQUE, phone TEXT, city TEXT, field TEXT, experience INTEGER, availability TEXT, skills TEXT, contract TEXT, linkedin TEXT, tags TEXT, owner TEXT REFERENCES profiles(id), archived INTEGER DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER candidates_timestamp AFTER UPDATE ON candidates FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE candidates SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE candidate_skills (
 id TEXT PRIMARY KEY NOT NULL,
 candidate_id TEXT REFERENCES candidates(id), skill TEXT, verified INTEGER DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER candidate_skills_timestamp AFTER UPDATE ON candidate_skills FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE candidate_skills SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE candidate_experiences (
 id TEXT PRIMARY KEY NOT NULL,
 candidate_id TEXT REFERENCES candidates(id), details TEXT, reviewed INTEGER DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER candidate_experiences_timestamp AFTER UPDATE ON candidate_experiences FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE candidate_experiences SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE candidate_consents (
 id TEXT PRIMARY KEY NOT NULL,
 candidate_id TEXT NOT NULL REFERENCES candidates(id), purpose TEXT NOT NULL, granted INTEGER NOT NULL, notice_version TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER candidate_consents_timestamp AFTER UPDATE ON candidate_consents FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE candidate_consents SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE companies (
 id TEXT PRIMARY KEY NOT NULL,
 name TEXT NOT NULL, city TEXT, sector TEXT, owner TEXT REFERENCES profiles(id), status TEXT, next_action TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER companies_timestamp AFTER UPDATE ON companies FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE companies SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE company_contacts (
 id TEXT PRIMARY KEY NOT NULL,
 company_id TEXT NOT NULL REFERENCES companies(id), name TEXT, position TEXT, email TEXT, phone TEXT, preference TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER company_contacts_timestamp AFTER UPDATE ON company_contacts FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE company_contacts SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE company_requests (
 id TEXT PRIMARY KEY NOT NULL,
 company_id TEXT NOT NULL REFERENCES companies(id), ref TEXT UNIQUE, kind TEXT, title TEXT, details TEXT, status TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER company_requests_timestamp AFTER UPDATE ON company_requests FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE company_requests SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE opportunities (
 id TEXT PRIMARY KEY NOT NULL,
 request_id TEXT NOT NULL UNIQUE REFERENCES company_requests(id), company_id TEXT REFERENCES companies(id), title TEXT, stage TEXT NOT NULL, owner TEXT REFERENCES profiles(id), next_action TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER opportunities_timestamp AFTER UPDATE ON opportunities FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE opportunities SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE jobs (
 id TEXT PRIMARY KEY NOT NULL,
 ref TEXT NOT NULL UNIQUE, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, field TEXT, company TEXT, description TEXT, missions TEXT, skills TEXT, training TEXT, experience TEXT, tech TEXT, city TEXT, contract TEXT, mode TEXT, salary TEXT, published TEXT, expires TEXT, status TEXT NOT NULL, verified INTEGER DEFAULT 0, scope TEXT NOT NULL DEFAULT 'interne',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER jobs_timestamp AFTER UPDATE ON jobs FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE jobs SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE applications (
 id TEXT PRIMARY KEY NOT NULL,
 candidate_id TEXT NOT NULL REFERENCES candidates(id), job_id TEXT REFERENCES jobs(id), ref TEXT UNIQUE NOT NULL, source TEXT, scope TEXT, message TEXT, stage TEXT, owner TEXT REFERENCES profiles(id),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER applications_timestamp AFTER UPDATE ON applications FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE applications SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE candidate_documents (
 id TEXT PRIMARY KEY NOT NULL,
 candidate_id TEXT NOT NULL REFERENCES candidates(id), application_id TEXT REFERENCES applications(id), content BLOB, mime TEXT, digest TEXT, scan TEXT NOT NULL DEFAULT 'quarantaine',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER candidate_documents_timestamp AFTER UPDATE ON candidate_documents FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE candidate_documents SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE company_documents (
 id TEXT PRIMARY KEY NOT NULL,
 request_id TEXT NOT NULL REFERENCES company_requests(id), content BLOB, mime TEXT, digest TEXT, scan TEXT NOT NULL DEFAULT 'quarantaine',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER company_documents_timestamp AFTER UPDATE ON company_documents FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE company_documents SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE interviews (
 id TEXT PRIMARY KEY NOT NULL,
 application_id TEXT NOT NULL REFERENCES applications(id), starts TEXT NOT NULL, title TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER interviews_timestamp AFTER UPDATE ON interviews FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE interviews SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE notes (
 id TEXT PRIMARY KEY NOT NULL,
 application_id TEXT REFERENCES applications(id), company_id TEXT REFERENCES companies(id), author TEXT REFERENCES profiles(id), body TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, CHECK((application_id IS NULL) != (company_id IS NULL))
);
CREATE TRIGGER notes_timestamp AFTER UPDATE ON notes FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE notes SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE activity_logs (
 id TEXT PRIMARY KEY NOT NULL,
 actor TEXT, action TEXT, target TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER activity_logs_timestamp AFTER UPDATE ON activity_logs FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE activity_logs SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE services (
 id TEXT PRIMARY KEY NOT NULL,
 slug TEXT UNIQUE NOT NULL, title TEXT, regulated INTEGER NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER services_timestamp AFTER UPDATE ON services FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE services SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE articles (
 id TEXT PRIMARY KEY NOT NULL,
 slug TEXT UNIQUE NOT NULL, category TEXT, title TEXT, summary TEXT, body TEXT, status TEXT, published TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER articles_timestamp AFTER UPDATE ON articles FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE articles SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE site_settings (
 id TEXT PRIMARY KEY NOT NULL,
 draft TEXT, published TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER site_settings_timestamp AFTER UPDATE ON site_settings FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE site_settings SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE feature_flags (
 id TEXT PRIMARY KEY NOT NULL,
 enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN(0,1)),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER feature_flags_timestamp AFTER UPDATE ON feature_flags FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE feature_flags SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE submissions (
 id TEXT PRIMARY KEY NOT NULL,
 ref TEXT UNIQUE, kind TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER submissions_timestamp AFTER UPDATE ON submissions FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE submissions SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE notifications (
 id TEXT PRIMARY KEY NOT NULL,
 kind TEXT, reference TEXT, state TEXT DEFAULT 'suspendue',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER notifications_timestamp AFTER UPDATE ON notifications FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE notifications SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE talent_ai_queue (
 id TEXT PRIMARY KEY NOT NULL,
 candidate_id TEXT REFERENCES candidates(id), task TEXT, source_hash TEXT, reviewed_by TEXT REFERENCES profiles(id), state TEXT DEFAULT 'bloqué',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER talent_ai_queue_timestamp AFTER UPDATE ON talent_ai_queue FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE talent_ai_queue SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE candidate_portfolio (
 id TEXT PRIMARY KEY NOT NULL,
 candidate_id TEXT NOT NULL REFERENCES candidates(id), kind TEXT, payload TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER candidate_portfolio_timestamp AFTER UPDATE ON candidate_portfolio FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE candidate_portfolio SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE TABLE tickets (
 id TEXT PRIMARY KEY NOT NULL,
 session_id TEXT REFERENCES sessions(id) ON DELETE CASCADE, document_id TEXT, kind TEXT, expires INTEGER,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER tickets_timestamp AFTER UPDATE ON tickets FOR EACH ROW WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE tickets SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
CREATE INDEX jobs_open ON jobs(status,expires);
CREATE INDEX applications_candidate ON applications(candidate_id);
CREATE INDEX requests_company ON company_requests(company_id);
CREATE INDEX applications_job ON applications(job_id);
CREATE VIEW permitted_cv AS SELECT d.id,d.content,d.mime,d.digest,d.scan FROM candidate_documents d WHERE d.scan IN ('interne-fictif','propre') AND EXISTS(SELECT 1 FROM profiles p JOIN user_roles r ON p.id=r.profile_id WHERE p.id=current_profile() AND p.active=1 AND (r.role_id='admin' OR (r.role_id='rh' AND p.cv=1)));
PRAGMA user_version=1;
COMMIT;
