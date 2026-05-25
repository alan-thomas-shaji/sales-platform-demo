import sqlite3

def run_migration():
    conn = sqlite3.connect('app.db')
    c = conn.cursor()
    columns = [
        ('status', 'VARCHAR(50) DEFAULT "PROSPECT"'),
        ('arr', 'FLOAT DEFAULT 0.0'),
        ('health_score', 'INTEGER'),
        ('renewal_date', 'VARCHAR(50)'),
        ('owner_name', 'VARCHAR(255)')
    ]
    
    for col, type_def in columns:
        try:
            c.execute(f'ALTER TABLE accounts ADD COLUMN {col} {type_def}')
            print(f"Added column {col}")
        except Exception as e:
            print(f"Column {col} might already exist: {e}")
            
    conn.commit()
    conn.close()

if __name__ == '__main__':
    run_migration()
