#!/usr/bin/env python3
"""Creates an admin SQL statement and writes the generated password to a file
(never to stdout). The vault can then ingest that file with --password-path.
Usage: python3 scripts/make_admin.py <email> "<name>" [role] [pwfile]
"""
import base64, hashlib, os, secrets, sys, datetime

email = sys.argv[1]
name = sys.argv[2]
role = sys.argv[3] if len(sys.argv) > 3 else 'admin'
pwfile = sys.argv[4] if len(sys.argv) > 4 else '/tmp/admin_pw.txt'

alphabet = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
pw = ''.join(secrets.choice(alphabet) for _ in range(24)) + 'aA9!'
salt = secrets.token_bytes(16)
digest = hashlib.pbkdf2_hmac('sha256', pw.encode(), salt, 10000, 32)
q = lambda s: "'" + str(s).replace("'", "''") + "'"
sql = ("INSERT INTO users (email,name,role,pass_hash,pass_salt,pass_iter,created_at) VALUES (%s,%s,%s,%s,%s,10000,%s);\n"
       % (q(email.lower()), q(name), q(role), q(base64.b64encode(digest).decode()),
          q(base64.b64encode(salt).decode()), q(datetime.datetime.utcnow().isoformat() + 'Z')))
open('/tmp/admin.sql', 'w').write(sql)
fd = os.open(pwfile, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
os.write(fd, pw.encode())
os.close(fd)
print('admin.sql written for', email, '- password saved to', pwfile)
