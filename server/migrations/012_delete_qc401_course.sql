-- Migration 012: Remove legacy demo course QC401 (Advanced Quantum Algorithms)
DELETE FROM courses WHERE id = 'CRS-273596' OR code = 'QC401';

