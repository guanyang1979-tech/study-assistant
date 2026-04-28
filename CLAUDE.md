# 云梯高中学习辅助系统 - 开发指南

## 全局准则

遵循 `~/.claude/CLAUDE.md` 中的四条核心原则：先想后写、简单优先、精准修改、目标驱动。

## 项目信息

- 技术栈：Electron + React + TypeScript + Vite + Tailwind CSS + sql.js
- 状态管理：Zustand
- 打包工具：electron-builder
- 数据库：sql.js (纯 JS SQLite)
- 版本：v1.1.0
- 路径：`D:\cc-projects\projects\study-assistant`

## 核心功能模块

1. **多用户系统** — 学生选择/创建账号，独立数据空间
2. **试卷录入** — 拍照上传 + 多模态 AI OCR 识别
3. **学情诊断** — 知识点权重 + 掌握度进度条表格
4. **练习生成** — 按知识点 + 难度 + 适配度生成题目
5. **智能组卷** — 根据薄弱环节自动生成完整试卷
6. **错题本** — 按科目/知识点筛选，查看错题详情
7. **AI 助手** — 对话式学习辅导，错题讲解（流式输出）
8. **学习计划** — 自动生成复习计划，进度跟踪

## 数据库表

| 表名 | 用途 |
|------|------|
| users | 学生账号 |
| questions | 题目库 |
| exams | 试卷记录 |
| answers | 做题记录 |
| wrong_questions | 错题本 |
| knowledge_mastery | 知识点掌握度 |
| generated_papers | 智能组卷 |
| study_plans | 学习计划 |
| app_config | 全局配置 |
| chat_history | AI 对话历史 |

## 适配范围

上海高中三年（高一~高三），覆盖全部高考科目（3+3模式）：
- 必考：语文、数学、英语（各150分）
- 选考（6选3）：物理、化学、生命科学、思想政治、历史、地理（各70分）
