-- Migration 010: Update 3rd Sem Course Titles & Subject Departments to Exact Subject Names
UPDATE courses SET title = 'Data Science', department = 'Data Science' WHERE id = 'CRS-CA301';
UPDATE courses SET title = 'Software Engineering', department = 'Software Engineering' WHERE id = 'CRS-CA302';
UPDATE courses SET title = 'Computer Networks', department = 'Computer Networks' WHERE id = 'CRS-CA303';
UPDATE courses SET title = 'Design & Analysis of Algorithm', department = 'Design & Analysis of Algorithm' WHERE id = 'CRS-CA304';
UPDATE courses SET title = 'Cyber Security', department = 'Cyber Security' WHERE id = 'CRS-CA305';
UPDATE courses SET title = 'Computer Lab (CA-391)', department = 'Data Science' WHERE id = 'CRS-CA391';

