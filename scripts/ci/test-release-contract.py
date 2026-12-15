"""Check publication/version boundaries without invoking Docker or a registry."""

import json
import os
import pathlib
import re
import subprocess
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parents[1] / "release-image.sh"


class ReleaseContract(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory(prefix="shipyard-release-contract-")
        self.addCleanup(self.directory.cleanup)
        self.root = pathlib.Path(self.directory.name)
        self.calls = self.root / "docker-calls.jsonl"
        docker = self.root / "docker"
        docker.write_text(
            "#!/usr/bin/env python3\nimport json,os,sys\n"
            "with open(os.environ['SMOKE_DOCKER_CALLS'],'a') as f: "
            "f.write(json.dumps(sys.argv[1:])+'\\n')\n"
        )
        docker.chmod(0o755)
        self.environment = {
            **os.environ,
            "DOCKER_BIN": str(docker),
            "SMOKE_DOCKER_CALLS": str(self.calls),
            "PUSH": "true",
            "TAG_LATEST": "false",
            "CHECKOUT_RELEASE": "false",
        }
        (self.root / "release.json").write_text('{"version":"1.5.41"}\n')

    def run_script(self, *args):
        result = subprocess.run(
            ["bash", str(SCRIPT), *args],
            cwd=self.root,
            env=self.environment,
            capture_output=True,
            text=True,
            timeout=10,
        )
        calls = [json.loads(line) for line in self.calls.read_text().splitlines()] if self.calls.exists() else []
        return result, calls

    def test_publication_fails_before_docker(self):
        result, calls = self.run_script("1.5.41")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Container Image", result.stderr)
        self.assertEqual(calls, [])

    def test_local_build_normalizes_version_without_publishing(self):
        result, calls = self.run_script("v1.5.41", "--no-push", "--load")
        self.assertEqual(result.returncode, 0, result.stderr)
        build = next(call for call in calls if call[:2] == ["buildx", "build"])
        self.assertIn("APP_VERSION=1.5.41", build)
        self.assertIn("org.opencontainers.image.version=1.5.41", build)
        self.assertIn("--load", build)
        self.assertNotIn("--push", build)

    def test_source_version_mismatch_never_builds(self):
        result, calls = self.run_script("1.5.42", "--no-push", "--load")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("must agree", result.stderr)
        self.assertFalse(any(call[:2] == ["buildx", "build"] for call in calls))

    def test_image_tag_mismatch_never_builds(self):
        result, calls = self.run_script("1.5.41", "--no-push", "--image-tag", "1.5.42")
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse(any(call[:2] == ["buildx", "build"] for call in calls))

    def test_historical_source_stays_locally_buildable(self):
        (self.root / "release.json").unlink()
        result, calls = self.run_script("1.5.40", "--no-push", "--load")
        self.assertEqual(result.returncode, 0, result.stderr)
        build = next(call for call in calls if call[:2] == ["buildx", "build"])
        self.assertIn("APP_VERSION=1.5.40", build)
        self.assertNotIn("--push", build)


class WorkflowReleaseIdentity(unittest.TestCase):
    """Check the caller inputs. The shared planner exercises Git tag resolution."""

    def test_shared_planner_enforces_source_and_requested_version(self):
        workflow = (SCRIPT.parents[1] / ".github/workflows/container.yml").read_text()
        jobs = workflow.split("\njobs:\n", 1)[1]
        self.assertEqual(re.findall(r"^  ([\w-]+):", jobs, re.MULTILINE), ["images"])
        self.assertIn(
            "\n    uses: abhi1693/actions/.github/workflows/container-images.yml@v1\n",
            jobs,
        )
        inputs = re.search(r"(?m)^    with:\n((?:      .+\n)+)", jobs)
        self.assertIsNotNone(inputs)
        values = dict(line.strip().split(": ", 1) for line in inputs[1].splitlines())
        self.assertEqual(values["publish"], "true")
        self.assertEqual(values["release-tag-policy"], "semver")
        self.assertEqual(values["version-file"], "release.json")
        self.assertEqual(values["version"], "${{ inputs.version }}")


if __name__ == "__main__":
    unittest.main()
