<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/logo-dark.webp">
    <source media="(prefers-color-scheme: light)" srcset="./public/logo-light.webp">
    <img src="./public/logo-light.webp" height="72" alt="Seqout">
  </picture>
</div>

<p align="center">
  <img src="https://img.shields.io/badge/license-BSD--3--Clause-blue" alt="License">
  <img src="https://img.shields.io/github/actions/workflow/status/saketlab/seqout-web/deploy.yml" alt="Build Status">
  <img src="https://img.shields.io/github/last-commit/saketlab/seqout-web" alt="Last Commit">
</p>
<p align="center">
  <a href="https://seqout.org/"><img src="https://img.shields.io/badge/seqout.org-276DC3?logo=googlechrome&logoColor=white" alt="seqout.org" height="26" style="border:0;vertical-align:middle"></a>
  <a href="https://seqout.org/cli/R/"><img src="https://img.shields.io/badge/R%20package-276DC3?logo=r&logoColor=white" alt="R package" height="26" style="border:0;vertical-align:middle"></a>
  <a href="https://seqout.org/cli/python/"><img src="https://img.shields.io/badge/Python%20client-276DC3?logo=python&logoColor=white" alt="Python client" height="26" style="border:0;vertical-align:middle"></a>
  <a href="https://seqout.org/cli/"><img src="https://img.shields.io/badge/CLI-276DC3?logo=gnometerminal&logoColor=white" alt="CLI" height="26" style="border:0;vertical-align:middle"></a>
  <a href="https://seqout.org/mcp/"><img src="https://img.shields.io/badge/MCP-276DC3?logo=modelcontextprotocol&logoColor=white" alt="MCP" height="26" style="border:0;vertical-align:middle"></a>
</p>

<p align="center">
  <a href="https://claude.ai/directory/seqout"><img src="https://img.shields.io/badge/Available_on-Claude-D97757?style=flat&logo=claude&logoColor=white" alt="Available on Claude" height="28" style="border:0;vertical-align:middle"></a>
  <a href="https://pypi.org/project/seqout/"><img src="https://img.shields.io/pypi/v/seqout?style=flat&logo=pypi&logoColor=white" alt="PyPI" height="28" style="border:0;vertical-align:middle"></a>
  <a href="https://cran.r-project.org/package=seqout"><img src="https://img.shields.io/cran/v/seqout?style=flat&logo=R&logoColor=white&color=276DC3" alt="CRAN" height="28" style="border:0;vertical-align:middle"></a>
</p>

Seqout is a search engine for finding genomic datasets across NCBI, EMBL-EBI, CNCB-NGDC & DDBJ portals. To learn more about how search works, [read more](https://seqout.org/howsearchworks).

## Harmonised sample metadata

Seqout harmonises heterogenous sample metadata into fifteen standardised attributes across different datasets hosted in different databases. This is available under the "Enriched" tab.

![Eniched samples screenshot](./screenshots/enirched.png)

Source code implementing the harmonisation pipeline is available at: https://github.com/saketlab/seqout-ingestion

## Semantically similar datasets

Apart from text-based search, Seqout also offers dataset discovery via semantic similarity using vector embeddings.

![Semantically similar datasets screenshot](./screenshots/neighbors.png)

We also have an embedding similarity-based 2D map of datasets across seven repositories. Visit [seqout.org/map](https://seqout.org/map).

![2D map screenshot](./screenshots/map.png)

## Connect with AI agents

Seqout also has an MCP server to help work with genomic datasets using AI agents (such as Claude, Codex, Antigravity etc.). Visit [seqout.org/mcp](https://seqout.org/mcp) for more information.

## CLI, Python & R packages

The `seqout` package is available via PyPI and CRAN. For docs, go here: https://seqout.org/cli/python/. This can be used as both CLI command and a Python package.

Documentation for the R package is available at: https://seqout.org/cli/R

Both the Python and R packages provide methods to easily go from dataset accession to counts matrix. Source code is available at: https://github.com/saketlab/seqout

Source code for the Seqout server is available at: https://github.com/saketlab/seqout-server

## Issues & support

Found a bug or have a feature request? Please use [GitHub Issues](https://github.com/saketlab/seqout-web/issues).

## License

[BSD-3-Clause license](https://github.com/saketlab/seqout-web?tab=BSD-3-Clause-1-ov-file)

## Citation

If you have found Seqout helpful for your research, please cite our paper [Assembling harmonised and read-verified cohorts across public sequencing archives](https://www.biorxiv.org/content/early/2026/12/22/2026.12.18.775314) with the following:

```bib
@article {MukherjeeSeqout2026,
	author = {Mukherjee, Aniruddha and Reddy, Mukesh and Choudhary, Saket},
	title = {Assembling harmonised and read-verified cohorts across public sequencing archives},
	elocation-id = {2026.12.18.775314},
	year = {2026},
	doi = {10.64898/2026.12.18.775314},
	publisher = {Cold Spring Harbor Laboratory},
  URL = {https://www.biorxiv.org/content/early/2026/12/22/2026.12.18.775314},
	eprint = {https://www.biorxiv.org/content/early/2026/12/22/2026.12.18.775314.full.pdf},
	journal = {bioRxiv}
}
```
